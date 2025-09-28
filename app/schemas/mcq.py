from typing import Optional

from pydantic import BaseModel


class MCQ(BaseModel):
    id: int
    question_id: int
    question_text: str
    answer_0: str
    answer_1: str
    answer_2: Optional[str] = None
    answer_3: Optional[str] = None
    answer_4: Optional[str] = None
    correct_ans: Optional[int] = None
    points: int

    class Config:
        from_attributes = True
