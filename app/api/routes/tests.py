import random
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional

from app.db.session import get_db
from app.models.models import Test, TestQuestion, Question, MCQ, ProgQ, User
from app.schemas.test import (
    StartTestResp, 
    GradeResp, 
    TestResult, 
    MCQResult, 
    ProgQResult,
    MCQAnswer,
    ProgQAnswer,
    TestFilters
)
from app.dependencies.auth import get_current_user, require_student, require_not_banned
from app.services.llm_service import grade_open_answer
from app.core.llm import GPTLLMDep

router = APIRouter(prefix="/tests", tags=["tests"])

@router.post("/start", response_model=StartTestResp)
async def start_test(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_student)
):
    """Pokretanje novog testa (18 pitanja: 15 MCQ + 3 otvorena)."""
    
    # Check if user has unfinished test
    unfinished_test = db.query(Test).filter(
        Test.student_id == current_user.id,
        Test.finished == False
    ).first()
    
    if unfinished_test:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Vec imate zapocet test. Zavrsite ga pre nego sto pokrenete novi."
        )
    
    # Get random questions (15 MCQ + 3 ProgQ)
    mcq_questions = db.query(Question).filter(
        Question.type == "mc",
        Question.banned == False
    ).join(MCQ).all()
    
    progq_questions = db.query(Question).filter(
        Question.type == "p",
        Question.banned == False
    ).join(ProgQ).all()
    
    if len(mcq_questions) < 15:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Nedovoljno MCQ pitanja u bazi podataka"
        )
    
    if len(progq_questions) < 3:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Nedovoljno programskih pitanja u bazi podataka"
        )
    
    # Randomly select questions
    selected_mcq = random.sample(mcq_questions, 15)
    selected_progq = random.sample(progq_questions, 3)

    # Compute max points dynamically based on selected questions
    total_max = sum(q.mcq.points for q in selected_mcq) + sum(q.progq.points for q in selected_progq)

    # Create test
    test = Test(
        student_id=current_user.id,
        max_points=total_max
    )
    db.add(test)
    db.flush()  # Get the ID
    
    # Create test questions with fixed sections:
    # - MCQ questions occupy serial numbers 1..15 (shuffled within MCQ)
    # - Programming questions occupy serial numbers 16..18 (shuffled within ProgQ)
    random.shuffle(selected_mcq)
    random.shuffle(selected_progq)

    ordered_questions = selected_mcq + selected_progq

    test_questions = []
    for i, question in enumerate(ordered_questions):
        test_question = TestQuestion(
            test_id=test.id,
            question_id=question.id,
            serial_number=i + 1
        )
        test_questions.append(test_question)
    
    db.add_all(test_questions)
    db.commit()
    db.refresh(test)
    
    # Return test info
    items = []
    for tq in test_questions:
        if tq.question.type == "mc":
            items.append({"question_id": tq.question_id, "type": "mc"})
        else:
            items.append({"question_id": tq.question_id, "type": "p"})
    
    return StartTestResp(id=test.id, items=items)

@router.get("/{test_id}")
async def get_test_question(
    test_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_student)
):
    """Dohvatanje sledeceg neodgovorenog pitanja iz testa."""
    
    test = db.query(Test).filter(
        Test.id == test_id,
        Test.student_id == current_user.id
    ).first()
    
    if not test:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Test nije pronadjen"
        )
    
    if test.finished:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Test je vec zavrsen"
        )

    # Get next unanswered question
    next_question = db.query(TestQuestion).filter(
        TestQuestion.test_id == test_id,
        TestQuestion.answered == False
    ).order_by(TestQuestion.serial_number).first()
    
    if not next_question:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Sva pitanja su odgovorena"
        )
    
    question = next_question.question
    
    if question.type == "mc" and question.mcq:
        # Return shuffled MCQ view
        from app.api.routes.questions import shuffle_mcq_answers
        shuffled_answers, answer_order = shuffle_mcq_answers(question.mcq)
        
        return {
            "question_id": question.id,
            "type": "mc",
            "question_text": question.mcq.question_text,
            "answers_shuffled": shuffled_answers,
            "answer_order": answer_order,
            "points": question.mcq.points,
            "serial_number": next_question.serial_number
        }
    elif question.type == "p" and question.progq:
        return {
            "question_id": question.id,
            "type": "p",
            "question_text": question.progq.question_text,
            "correct_hint": question.progq.correct_ans,
            "points": question.progq.points,
            "serial_number": next_question.serial_number
        }

@router.post("/{test_id}/answer")
async def submit_answer(
    llm: GPTLLMDep,
    test_id: int,
    answer_data: MCQAnswer | ProgQAnswer,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_student),

):
    """Predavanje odgovora na pitanje."""
    
    test = db.query(Test).filter(
        Test.id == test_id,
        Test.student_id == current_user.id
    ).first()
    
    if not test:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Test nije pronadjen"
        )
    
    if test.finished:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Test je vec zavrsen"
        )
    
    # Get test question
    test_question = db.query(TestQuestion).filter(
        TestQuestion.test_id == test_id,
        TestQuestion.question_id == answer_data.question_id
    ).first()
    
    if not test_question:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Pitanje nije pronadjeno u testu"
        )
    
    was_answered = bool(test_question.answered)

    question = test_question.question
    
    if question.type == "mc" and question.mcq:
        # Handle MCQ answer
        if not isinstance(answer_data, MCQAnswer):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Neispravan format odgovora za MCQ"
            )
        
        # Check if answer is correct
        is_correct = answer_data.selected_original_index == question.mcq.correct_ans
        points = question.mcq.points if is_correct else 0
        
        test_question.selected_index = answer_data.selected_original_index
        test_question.points_scored = points
        test_question.answered = True
        
    elif question.type == "p" and question.progq:
        # Handle ProgQ answer: samo sacuvaj tekst; ocenjivanje na kraju
        if not isinstance(answer_data, ProgQAnswer):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Neispravan format odgovora za programsko pitanje"
            )

        test_question.student_answer_text = answer_data.student_answer_text
        test_question.gpt_score = 0
        test_question.gpt_feedback = None
        test_question.points_scored = 0
        test_question.answered = True
    
    db.commit()
    
    return {"message": "Odgovor je uspesno predat", "updated": bool(was_answered)}

@router.post("/{test_id}/grade", response_model=GradeResp)
async def grade_test(
    llm: GPTLLMDep,
    test_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_student)
):
    """Zavrsavanje i ocenjivanje testa."""
    
    test = db.query(Test).filter(
        Test.id == test_id,
        Test.student_id == current_user.id
    ).first()
    
    if not test:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Test nije pronadjen"
        )
    
    if test.finished:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Test je vec zavrsen"
        )
    
    # Auto-complete unanswered questions as zero-point answers
    unanswered = db.query(TestQuestion).filter(
        TestQuestion.test_id == test_id,
        TestQuestion.answered == False
    ).all()

    for tq in unanswered:
        q = tq.question
        # Mark as answered with 0 points
        tq.points_scored = 0
        if q.type == "p" and q.progq:
            # For programming questions, set explicit zero score and feedback
            tq.gpt_score = 0
            if not tq.gpt_feedback:
                tq.gpt_feedback = "Nije odgovoreno"
            if not tq.student_answer_text:
                tq.student_answer_text = ""
        # For MCQ, we leave selected_index as None to indicate no answer
        tq.answered = True
    
    if unanswered:
        db.flush()

    # Ocenjivanje programerskih pitanja (jednom, na kraju)
    prog_items = db.query(TestQuestion).filter(
        TestQuestion.test_id == test_id
    ).all()
    for tq in prog_items:
        question = tq.question
        if question.type == "p" and question.progq:
            text = tq.student_answer_text or ""
            if text.strip():
                score, feedback = await grade_open_answer(
                    question.progq.question_text,
                    question.progq.correct_ans,
                    text,
                    llm
                )
                tq.gpt_score = score
                tq.gpt_feedback = feedback
                tq.points_scored = score
            else:
                tq.gpt_score = 0
                if not tq.gpt_feedback:
                    tq.gpt_feedback = "Nije odgovoreno"
                tq.points_scored = 0
    db.flush()
    
    # Calculate total points
    total_points = db.query(TestQuestion.points_scored).filter(
        TestQuestion.test_id == test_id
    ).sum() if hasattr(db.query(TestQuestion.points_scored), 'sum') else None
    if total_points is None:
        # Fallback for SQLAlchemy versions without sum() in this pattern
        total_points = sum(
            (tq.points_scored or 0)
            for tq in db.query(TestQuestion).filter(TestQuestion.test_id == test_id).all()
        )
    
    # Update test
    test.points_scored = total_points
    test.finished = True
    test.finished_at = datetime.utcnow()
    
    db.commit()
    
    # Calculate percentage and pass status
    percent = (total_points / test.max_points) * 100
    passed = percent >= 60  # 60% threshold
    
    return GradeResp(
        points_scored=total_points,
        max_points=test.max_points,
        percent=round(percent, 1),
        passed=passed,
    )

@router.get("/{test_id}/results", response_model=TestResult)
async def get_test_results(
    test_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_student)
):
    """Dohvatanje rezultata testa."""
    
    test = db.query(Test).filter(
        Test.id == test_id,
        Test.student_id == current_user.id
    ).first()
    
    if not test:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Test nije pronadjen"
        )
    
    if not test.finished:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Test nije zavrsen"
        )
    
    # Get test questions
    test_questions = db.query(TestQuestion).filter(
        TestQuestion.test_id == test_id
    ).order_by(TestQuestion.serial_number).all()
    
    # Build results
    items = []
    for tq in test_questions:
        question = tq.question
        
        if question.type == "mc" and question.mcq:
            items.append(MCQResult(
                type="mc",
                question_id=question.id,
                correct=tq.selected_index == question.mcq.correct_ans,
                selected_original_index=tq.selected_index if tq.selected_index is not None else None,
                correct_index=question.mcq.correct_ans,
                points=tq.points_scored
            ))
        elif question.type == "p" and question.progq:
            items.append(ProgQResult(
                type="p",
                question_id=question.id,
                score=tq.gpt_score,
                feedback=tq.gpt_feedback or "",
                text=tq.student_answer_text or ""
            ))
    
    # Calculate summary
    total_points = sum(item.points if hasattr(item, 'points') else item.score for item in items)
    percent = (total_points / test.max_points) * 100
    passed = percent >= 60
    
    summary = GradeResp(
        points_scored=total_points,
        max_points=test.max_points,
        percent=round(percent, 1),
        passed=passed
    )
    
    return TestResult(
        summary=summary,
        started_at=test.started_at,
        finished_at=test.finished_at or datetime.utcnow(),
        items=items
    )

@router.get("/mine")
async def get_my_tests(
    passed: Optional[bool] = Query(None, description="Da li je test polozen"),
    date_from: Optional[datetime] = Query(None, description="Datum od"),
    date_to: Optional[datetime] = Query(None, description="Datum do"),
    page: int = Query(1, ge=1, description="Broj stranice"),
    size: int = Query(20, ge=1, le=100, description="Velicina stranice"),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_student)
):
    """Dohvatanje mojih testova sa filterima."""
    
    query = db.query(Test).filter(Test.student_id == current_user.id)
    
    if passed is not None:
        # Calculate pass threshold
        query = query.filter(Test.points_scored >= Test.max_points * 0.6)
    
    if date_from:
        query = query.filter(Test.started_at >= date_from)
    
    if date_to:
        query = query.filter(Test.started_at <= date_to)
    
    # Order by most recent
    query = query.order_by(Test.started_at.desc())
    
    # Apply pagination
    offset = (page - 1) * size
    tests = query.offset(offset).limit(size).all()
    
    # Convert to response format
    result = []
    for test in tests:
        percent = (test.points_scored / test.max_points) * 100
        passed = percent >= 60
        
        result.append({
            "id": test.id,
            "started_at": test.started_at,
            "finished_at": test.finished_at,
            "points_scored": test.points_scored,
            "max_points": test.max_points,
            "percent": round(percent, 1),
            "passed": passed,
            "finished": test.finished
        })
    
    return result

@router.get("/mine/unfinished/latest")
async def get_latest_unfinished_test(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_student)
):
    """Return the most recent unfinished test for the logged-in student."""
    test = (
        db.query(Test)
        .filter(Test.student_id == current_user.id, Test.finished == False)
        .order_by(Test.started_at.desc())
        .first()
    )

    if not test:
        return {"test": None}

    return {
        "test": {
            "id": test.id,
            "started_at": test.started_at,
            "finished_at": test.finished_at,
            "points_scored": test.points_scored,
            "max_points": test.max_points,
            "finished": test.finished,
        }
    }


@router.get("/{test_id}/question/{serial_number}")
async def get_question_by_serial(
    test_id: int,
    serial_number: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_student)
):
    """Dohvata pitanje po rednom broju u testu (dozvoljava navigaciju napred/nazad)."""
    test = db.query(Test).filter(
        Test.id == test_id,
        Test.student_id == current_user.id
    ).first()

    if not test:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Test nije pronaden")

    tq = db.query(TestQuestion).filter(
        TestQuestion.test_id == test_id,
        TestQuestion.serial_number == serial_number
    ).first()

    if not tq:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pitanje nije pronadeno")

    total_questions = db.query(TestQuestion).filter(TestQuestion.test_id == test_id).count()
    q = tq.question

    base = {
        "question_id": q.id,
        "serial_number": tq.serial_number,
        "total_questions": total_questions,
        "already_answered": bool(tq.answered),
        "points": 0,
    }

    if q.type == "mc" and q.mcq:
        from app.api.routes.questions import shuffle_mcq_answers
        shuffled_answers, answer_order = shuffle_mcq_answers(q.mcq)
        payload = {
            **base,
            "type": "mc",
            "question_text": q.mcq.question_text,
            "answers_shuffled": shuffled_answers,
            "answer_order": answer_order,
            "points": q.mcq.points,
        }
        if tq.selected_index is not None:
            payload["selected_original_index"] = tq.selected_index
        return payload
    elif q.type == "p" and q.progq:
        payload = {
            **base,
            "type": "p",
            "question_text": q.progq.question_text,
            "correct_hint": q.progq.correct_ans,
            "points": q.progq.points,
        }
        if tq.student_answer_text:
            payload["student_answer_text"] = tq.student_answer_text
        return payload
    else:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Nepodrzan tip pitanja")




