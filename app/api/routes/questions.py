import random
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional
from datetime import datetime

from app.db.session import get_db
from app.models.models import Question, MCQ, ProgQ, User
from app.schemas.question import QuestionList, MCQView, ProgQView, MCQ as MCQSchema, ProgQ as ProgQSchema
from app.dependencies.auth import get_current_user, require_teacher, require_admin, require_not_banned

router = APIRouter(prefix="/questions", tags=["questions"])

def shuffle_mcq_answers(mcq: MCQ) -> tuple[List[str], List[int]]:
    """Shuffle MCQ answers and return shuffled list + original index mapping."""
    answers = [mcq.answer_0, mcq.answer_1]
    if mcq.answer_2:
        answers.append(mcq.answer_2)
    if mcq.answer_3:
        answers.append(mcq.answer_3)
    if mcq.answer_4:
        answers.append(mcq.answer_4)
    
    # Create index mapping
    indices = list(range(len(answers)))
    
    # Shuffle both lists together
    combined = list(zip(answers, indices))
    random.shuffle(combined)
    shuffled_answers, answer_order = zip(*combined)
    
    return list(shuffled_answers), list(answer_order)

@router.get("/", response_model=List[QuestionList])
async def get_questions(
    type: Optional[str] = Query(None, description="Tip pitanja (mc/p)"),
    banned: Optional[bool] = Query(None, description="Da li je pitanje zabranjeno"),
    teacher_id: Optional[int] = Query(None, description="ID nastavnika"),
    page: Optional[int] = Query(None, ge=1, description="Broj stranice"),
    size: Optional[int] = Query(None, ge=1, le=1000, description="Veličina stranice"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Dohvatanje liste pitanja sa filterima."""
    
    # Eager load related MCQ/ProgQ to avoid N+1 and ensure availability
    query = db.query(Question).options(
        joinedload(Question.mcq),
        joinedload(Question.progq)
    )
    
    if type:
        query = query.filter(Question.type == type)
    
    if banned is not None:
        query = query.filter(Question.banned == banned)
    
    if teacher_id:
        query = query.filter(Question.teacher_id == teacher_id)
    
    questions_query = query
    if size:
        current_page = page or 1
        offset = (current_page - 1) * size
        questions_query = questions_query.offset(offset).limit(size)
    questions = questions_query.all()
    
    # Convert to response format
    result = []
    for question in questions:
        # Ensure we only return rows that can satisfy the response model
        if question.type == "mc":
            if not question.mcq:
                # Inconsistent data; skip to avoid response validation error
                continue
            question_data = {
                "id": question.id,
                "type": question.type,
                "banned": question.banned,
                "created_at": question.created_at,
                "teacher_id": question.teacher_id,
                "question_text": question.mcq.question_text,
                "points": question.mcq.points,
            }
        elif question.type == "p":
            if not question.progq:
                continue
            question_data = {
                "id": question.id,
                "type": question.type,
                "banned": question.banned,
                "created_at": question.created_at,
                "teacher_id": question.teacher_id,
                "question_text": question.progq.question_text,
                "points": question.progq.points,
            }
        else:
            # Unknown type; skip
            continue

        result.append(question_data)
    
    return result

@router.get("/count")
async def count_questions(
    type: Optional[str] = Query(None, description="Tip pitanja (mc/p)"),
    banned: Optional[bool] = Query(None),
    teacher_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Question)
    if type:
        query = query.filter(Question.type == type)
    if banned is not None:
        query = query.filter(Question.banned == banned)
    if teacher_id:
        query = query.filter(Question.teacher_id == teacher_id)
    total = query.count()
    return {"total": total}

@router.get("/mcq/{question_id}", response_model=MCQView)
async def get_mcq_question(
    question_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_not_banned())
):
    """Dohvatanje MCQ pitanja sa promesanim odgovorima."""
    
    question = db.query(Question).filter(
        Question.id == question_id,
        Question.type == "mc",
        Question.banned == False
    ).join(MCQ).first()
    
    if not question or not question.mcq:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="MCQ pitanje nije pronađeno"
        )
    
    # Shuffle answers
    shuffled_answers, answer_order = shuffle_mcq_answers(question.mcq)
    
    return MCQView(
        id=question.mcq.id,
        question_text=question.mcq.question_text,
        answers_shuffled=shuffled_answers,
        answer_order=answer_order,
        points=question.mcq.points
    )

@router.get("/progq/{question_id}", response_model=ProgQView)
async def get_progq_question(
    question_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_not_banned())
):
    """Dohvatanje programskog pitanja."""
    
    question = db.query(Question).filter(
        Question.id == question_id,
        Question.type == "p",
        Question.banned == False
    ).join(ProgQ).first()
    
    if not question or not question.progq:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Programsko pitanje nije pronađeno"
        )
    
    return ProgQView(
        id=question.progq.id,
        question_text=question.progq.question_text,
        points=question.progq.points
    )

@router.post("/mcq", response_model=MCQView)
async def create_mcq_question(
    question_data: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_teacher)
):
    """Kreiranje novog MCQ pitanja (samo nastavnici)."""
    
    # Create question
    question = Question(
        teacher_id=current_user.id,
        type="mc"
    )
    db.add(question)
    db.flush()
    
    # Create MCQ
    mcq = MCQ(
        question_id=question.id,
        question_text=question_data["question_text"],
        answer_0=question_data["answer_0"],
        answer_1=question_data["answer_1"],
        answer_2=question_data.get("answer_2"),
        answer_3=question_data.get("answer_3"),
        answer_4=question_data.get("answer_4"),
        correct_ans=question_data["correct_ans"],
        points=question_data.get("points", 3)
    )
    db.add(mcq)
    db.commit()
    db.refresh(question)
    
    # Return shuffled view
    shuffled_answers, answer_order = shuffle_mcq_answers(mcq)
    
    return MCQView(
        id=mcq.id,
        question_text=mcq.question_text,
        answers_shuffled=shuffled_answers,
        answer_order=answer_order,
        points=mcq.points
    )

@router.post("/progq", response_model=ProgQView)
async def create_progq_question(
    question_data: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_teacher)
):
    """Kreiranje novog programskog pitanja (samo nastavnici)."""
    
    # Create question
    question = Question(
        teacher_id=current_user.id,
        type="p"
    )
    db.add(question)
    db.flush()
    
    # Create ProgQ
    progq = ProgQ(
        question_id=question.id,
        question_text=question_data["question_text"],
        correct_ans=question_data.get("correct_ans"),
        points=question_data.get("points", 5)
    )
    db.add(progq)
    db.commit()
    db.refresh(question)
    
    return ProgQView(
        id=progq.id,
        question_text=progq.question_text,
        points=progq.points
    )

@router.put("/{question_id}/ban")
async def toggle_question_ban(
    question_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_not_banned())
):
    """Zabrana/odobravanje pitanja (admin bilo koje; nastavnik samo svoja)."""
    # Učitaj pitanje i proveri postojanje
    question = db.query(Question).filter(Question.id == question_id).first()
    if not question:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pitanje nije pronađeno")
    # Provera dozvola
    is_admin = current_user.role and current_user.role.name == "admin"
    is_owner = question.teacher_id == current_user.id
    if not (is_admin or is_owner):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Nemate prava za ovu akciju"
        )

    question = db.query(Question).filter(Question.id == question_id).first()
    if not question:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Pitanje nije pronađeno"
        )
    
    question.banned = not question.banned
    question.last_edited_by = current_user.id
    question.last_edited_at = datetime.utcnow()
    
    db.commit()
    
    action = "zabranjeno" if question.banned else "odobreno"
    return {"message": f"Pitanje je {action}"}


@router.get("/mcq/{question_id}/details", response_model=MCQSchema)
async def get_mcq_details(
    question_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_teacher)
):
    q = db.query(Question).filter(Question.id == question_id, Question.type == "mc").first()
    if not q or not q.mcq:
        raise HTTPException(status_code=404, detail="MCQ nije pronađen")
    if current_user.role.name != "admin" and q.teacher_id != current_user.id:
        raise HTTPException(status_code=403, detail="Nemate prava za ovu akciju")
    return q.mcq

@router.put("/mcq/{question_id}", response_model=MCQSchema)
async def update_mcq_question(
    question_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_teacher)
):
    q = db.query(Question).filter(Question.id == question_id, Question.type == "mc").first()
    if not q or not q.mcq:
        raise HTTPException(status_code=404, detail="MCQ nije pronađen")
    if current_user.role.name != "admin" and q.teacher_id != current_user.id:
        raise HTTPException(status_code=403, detail="Nemate prava za ovu akciju")
    mcq = q.mcq
    for field in ["question_text", "answer_0", "answer_1", "answer_2", "answer_3", "answer_4", "correct_ans", "points"]:
        if field in payload and payload[field] is not None:
            setattr(mcq, field, payload[field])
    q.last_edited_by = current_user.id
    q.last_edited_at = datetime.utcnow()
    db.commit()
    db.refresh(mcq)
    return mcq

@router.get("/progq/{question_id}/details", response_model=ProgQSchema)
async def get_progq_details(
    question_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_teacher)
):
    q = db.query(Question).filter(Question.id == question_id, Question.type == "p").first()
    if not q or not q.progq:
        raise HTTPException(status_code=404, detail="ProgQ nije pronađen")
    if current_user.role.name != "admin" and q.teacher_id != current_user.id:
        raise HTTPException(status_code=403, detail="Nemate prava za ovu akciju")
    return q.progq

@router.put("/progq/{question_id}", response_model=ProgQSchema)
async def update_progq_question(
    question_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_teacher)
):
    q = db.query(Question).filter(Question.id == question_id, Question.type == "p").first()
    if not q or not q.progq:
        raise HTTPException(status_code=404, detail="ProgQ nije pronađen")
    if current_user.role.name != "admin" and q.teacher_id != current_user.id:
        raise HTTPException(status_code=403, detail="Nemate prava za ovu akciju")
    progq = q.progq
    for field in ["question_text", "correct_ans", "points"]:
        if field in payload and payload[field] is not None:
            setattr(progq, field, payload[field])
    q.last_edited_by = current_user.id
    q.last_edited_at = datetime.utcnow()
    db.commit()
    db.refresh(progq)
    return progq

@router.delete("/{question_id}")
async def delete_question(
    question_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    q = db.query(Question).filter(Question.id == question_id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Pitanje nije pronađeno")
    db.delete(q)
    db.commit()
    return {"message": "Pitanje obrisano"}
