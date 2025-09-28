from sqlalchemy.orm import Session
from app.models import models


def create_role(db: Session, name: str) -> models.Role:
    role = models.Role(name=name)
    db.add(role)
    db.commit()
    db.refresh(role)
    return role


def get_role(db: Session, role_id: int) -> models.Role | None:
    return db.query(models.Role).filter_by(id=role_id).first()


def get_role_by_name(db: Session, name: str) -> models.Role | None:
    return db.query(models.Role).filter_by(name=name).first()


def create_user(
    db: Session,
    username: str,
    email: str,
    password_hash: str,
    role_id: int | None = None,
) -> models.User:
    user = models.User(
        username=username,
        email=email,
        password_hash=password_hash,
        role_id=role_id,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def get_user(db: Session, user_id: int) -> models.User | None:
    return db.query(models.User).filter_by(id=user_id).first()


def create_question(db: Session, teacher_id: int, q_type: str) -> models.Question:
    question = models.Question(teacher_id=teacher_id, type=q_type)
    db.add(question)
    db.commit()
    db.refresh(question)
    return question


def get_question(db: Session, question_id: int) -> models.Question | None:
    return db.query(models.Question).filter_by(id=question_id).first()


def create_mcq(
    db: Session,
    question_id: int,
    question_text: str,
    answers: list[str],
    correct_ans: int,
    points: int = 3,
) -> models.MCQ:
    mcq = models.MCQ(
        question_id=question_id,
        question_text=question_text,
        answer_0=answers[0],
        answer_1=answers[1],
        answer_2=answers[2] if len(answers) > 2 else None,
        answer_3=answers[3] if len(answers) > 3 else None,
        answer_4=answers[4] if len(answers) > 4 else None,
        correct_ans=correct_ans,
        points=points,
    )
    db.add(mcq)
    db.commit()
    db.refresh(mcq)
    return mcq


def get_mcq(db: Session, mcq_id: int) -> models.MCQ | None:
    return db.query(models.MCQ).filter_by(id=mcq_id).first()


def create_progq(
    db: Session,
    question_id: int,
    question_text: str,
    correct_ans: str | None = None,
    points: int = 5,
) -> models.ProgQ:
    progq = models.ProgQ(
        question_id=question_id,
        question_text=question_text,
        correct_ans=correct_ans,
        points=points,
    )
    db.add(progq)
    db.commit()
    db.refresh(progq)
    return progq


def get_progq(db: Session, progq_id: int) -> models.ProgQ | None:
    return db.query(models.ProgQ).filter_by(id=progq_id).first()


def create_test(db: Session, student_id: int, max_points: int = 60) -> models.Test:
    test = models.Test(student_id=student_id, max_points=max_points)
    db.add(test)
    db.commit()
    db.refresh(test)
    return test


def get_test(db: Session, test_id: int) -> models.Test | None:
    return db.query(models.Test).filter_by(id=test_id).first()


def add_question_to_test(db: Session, test_id: int, question_id: int) -> models.TestQuestion:
    link = models.TestQuestion(test_id=test_id, question_id=question_id)
    db.add(link)
    db.commit()
    db.refresh(link)
    return link


def get_test_question(
    db: Session, test_id: int, question_id: int
) -> models.TestQuestion | None:
    return (
        db.query(models.TestQuestion)
        .filter_by(test_id=test_id, question_id=question_id)
        .first()
    )
