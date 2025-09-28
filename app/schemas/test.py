
from datetime import datetime
from typing import Optional, List, Union

from pydantic import BaseModel

# Test creation and basic info
class TestBase(BaseModel):
    max_points: int = 60

class TestCreate(TestBase):
    pass

class Test(TestBase):
    id: int
    student_id: int
    started_at: datetime
    finished_at: Optional[datetime] = None
    points_scored: int = 0
    finished: bool = False

    class Config:
        from_attributes = True

# Test start response
class StartTestResp(BaseModel):
    id: int
    items: List[dict]  # {question_id: int, type: 'mc'|'p'}

# Test question schemas
class TestQuestionBase(BaseModel):
    serial_number: int
    answered: bool = False
    points_scored: int = 0

class TestQuestion(TestQuestionBase):
    test_id: int
    question_id: int
    selected_index: Optional[int] = None
    student_answer_text: Optional[str] = None
    gpt_score: int = 0
    gpt_feedback: Optional[str] = None

    class Config:
        from_attributes = True

# Answer submission schemas
class MCQAnswer(BaseModel):
    question_id: int
    selected_original_index: int

class ProgQAnswer(BaseModel):
    question_id: int
    student_answer_text: str

class TestAnswer(BaseModel):
    question_id: int
    answer: Union[MCQAnswer, ProgQAnswer]

# Test grading response
class GradeResp(BaseModel):
    points_scored: int
    max_points: int
    percent: float
    passed: bool

# Test results
class MCQResult(BaseModel):
    type: str = "mc"
    question_id: int
    correct: bool
    selected_original_index: Optional[int] = None
    correct_index: int
    points: int

class ProgQResult(BaseModel):
    type: str = "p"
    question_id: int
    score: int
    feedback: str
    text: str

class TestResult(BaseModel):
    summary: GradeResp
    started_at: datetime
    finished_at: datetime
    items: List[Union[MCQResult, ProgQResult]]

# Test filters for listing
class TestFilters(BaseModel):
    passed: Optional[bool] = None
    date_from: Optional[datetime] = None
    date_to: Optional[datetime] = None
    page: int = 1
    size: int = 20