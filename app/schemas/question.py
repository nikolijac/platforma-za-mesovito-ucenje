from datetime import datetime
from typing import Optional, List

from pydantic import BaseModel

class QuestionBase(BaseModel):
    question_text: str
    points: Optional[int] = None

class MCQBase(QuestionBase):
    answer_0: str
    answer_1: str
    answer_2: Optional[str] = None
    answer_3: Optional[str] = None
    answer_4: Optional[str] = None
    correct_ans: int

class MCQCreate(MCQBase):
    pass

class MCQUpdate(MCQBase):
    question_text: Optional[str] = None
    answer_0: Optional[str] = None
    answer_1: Optional[str] = None
    answer_2: Optional[str] = None
    answer_3: Optional[str] = None
    answer_4: Optional[str] = None
    correct_ans: Optional[int] = None
    points: Optional[int] = None

class MCQ(MCQBase):
    id: int
    question_id: int
    points: int

    class Config:
        from_attributes = True

# MCQ view model for students (shuffled answers)
class MCQView(BaseModel):
    id: int
    type: str = "mc"
    question_text: str
    answers_shuffled: List[str]
    answer_order: List[int]  # mapping displayIndex -> originalIndex
    points: int

    class Config:
        from_attributes = True


class ProgQBase(QuestionBase):
    correct_ans: Optional[str] = None

class ProgQCreate(ProgQBase):
    pass

class ProgQUpdate(ProgQBase):
    question_text: Optional[str] = None
    correct_ans: Optional[str] = None
    points: Optional[int] = None

class ProgQ(ProgQBase):
    id: int
    question_id: int
    points: int

    class Config:
        from_attributes = True

# ProgQ view model for students
class ProgQView(BaseModel):
    id: int
    type: str = "p"
    question_text: str
    correct_hint: Optional[str] = None
    points: int

    class Config:
        from_attributes = True

# Question schemas
class Question(QuestionBase):
    id: int
    teacher_id: int
    created_at: datetime
    last_edited_by: Optional[int] = None
    last_edited_at: datetime
    mcq: Optional[MCQ] = None
    progq: Optional[ProgQ] = None

    class Config:
        from_attributes = True

class QuestionSimple(BaseModel):
    id: int
    type: str
    question_text: str
    teacher_username: str
    banned: bool
    created_at: datetime
    points: int

    class Config:
        from_attributes = True

# Question filters
class QuestionFilters(BaseModel):
    type: Optional[str] = None
    creator: Optional[str] = None
    banned: Optional[bool] = None
    search: Optional[str] = None
    page: int = 1
    size: int = 20

class QuestionList(BaseModel):
    id: int
    type: str
    banned: bool
    created_at: datetime
    teacher_id: int
    question_text: str
    points: int

    class Config:
        from_attributes = True