from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, Text, DateTime, SmallInteger
from sqlalchemy.orm import relationship, declarative_base
import datetime

Base = declarative_base()

class Role(Base):
    __tablename__ = "roles"

    id = Column(Integer, primary_key=True)
    name = Column(String, unique=True, nullable=False)

    users = relationship("User", back_populates="role")


class Question(Base):
    __tablename__ = "questions"

    id = Column(Integer, primary_key=True)
    teacher_id = Column(Integer, ForeignKey("users.id"))
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    type = Column(String, nullable=False)
    banned = Column(Boolean, default=False)
    last_edited_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    last_edited_at = Column(DateTime, default=datetime.datetime.utcnow)

    teacher = relationship(
        "User",
        back_populates="questions",
        foreign_keys=[teacher_id]
    )
    editor = relationship(
        "User",
        back_populates="edits",
        foreign_keys=[last_edited_by]
    )

    mcq = relationship("MCQ", uselist=False, back_populates="question", cascade="all, delete-orphan")
    progq = relationship("ProgQ", uselist=False, back_populates="question", cascade="all, delete-orphan")
    tests = relationship("TestQuestion", back_populates="question")

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True)
    username = Column(String, unique=True, nullable=False)
    email = Column(String, unique=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role_id = Column(Integer, ForeignKey("roles.id"))
    banned = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    role = relationship("Role", back_populates="users")
    questions = relationship(
        "Question",
        back_populates="teacher",
        foreign_keys="[Question.teacher_id]"
    )

    edits = relationship(
        "Question",
        back_populates="editor",
        foreign_keys="[Question.last_edited_by]"
    )
    tests = relationship("Test", back_populates="student")

    prog_langs = relationship(
        "StudentProgLang",
        back_populates="student",
        cascade="all, delete-orphan"
    )

class MCQ(Base):
    __tablename__ = "mcq"

    id = Column(Integer, primary_key=True)
    question_id = Column(Integer, ForeignKey("questions.id", ondelete="CASCADE"), unique=True)
    question_text = Column(Text, nullable=False)
    answer_0 = Column(Text, nullable=False)
    answer_1 = Column(Text, nullable=False)
    answer_2 = Column(Text)
    answer_3 = Column(Text)
    answer_4 = Column(Text)
    correct_ans = Column(Integer)
    points = Column(Integer, default=3)

    question = relationship("Question", back_populates="mcq")

class ProgQ(Base):
    __tablename__ = "progq"

    id = Column(Integer, primary_key=True)
    question_id = Column(Integer, ForeignKey("questions.id", ondelete="CASCADE"), unique=True)
    question_text = Column(Text, nullable=False)
    correct_ans = Column(Text)
    points = Column(Integer, default=5)

    question = relationship("Question", back_populates="progq")

class Test(Base):
    __tablename__ = "tests"

    id = Column(Integer, primary_key=True)
    student_id = Column(Integer, ForeignKey("users.id"))
    started_at = Column(DateTime, default=datetime.datetime.utcnow)
    finished_at = Column(DateTime)
    max_points = Column(Integer, default=60)
    points_scored = Column(Integer, default=0)

    finished = Column(Boolean, nullable=False, default=False)

    student = relationship("User", back_populates="tests")
    questions = relationship(
        "TestQuestion", back_populates="test", cascade="all, delete-orphan"
    )

class TestQuestion(Base):
    __tablename__ = "tests_have_questions"

    test_id = Column(Integer, ForeignKey("tests.id", ondelete="CASCADE"), primary_key=True)
    question_id = Column(Integer, ForeignKey("questions.id"), primary_key=True)

    serial_number = Column(Integer, nullable=False, default=1)
    answered = Column(Boolean, default=False)
    points_scored = Column(Integer, default=0)
    
    # New fields for storing answers and LLM feedback
    selected_index = Column(SmallInteger, nullable=True)  # For MCQ original index chosen
    student_answer_text = Column(Text, nullable=True)     # For open answers
    gpt_score = Column(SmallInteger, default=0, nullable=False)  # 0-5 for open answers
    gpt_feedback = Column(Text, nullable=True)           # Explanation returned by LLM

    test = relationship("Test", back_populates="questions")
    question = relationship("Question", back_populates="tests")


class ProgLang(Base):
    __tablename__ = "prog_lang"

    id = Column(Integer, primary_key=True)
    name = Column(Text, nullable=False)

    students = relationship(
        "StudentProgLang",
        back_populates="prog_lang",
        cascade="all, delete-orphan"
    )

class StudentProgLang(Base):
    __tablename__ = "student_prog_lang"

    id = Column(Integer, primary_key=True)
    student_id = Column(Integer, ForeignKey("users.id"))
    prog_lang_id = Column(Integer, ForeignKey("prog_lang.id"))

    student = relationship("User")
    prog_lang = relationship("ProgLang")
