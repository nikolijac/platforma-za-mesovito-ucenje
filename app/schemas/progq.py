from typing import Optional

from pydantic import BaseModel


class ProgQ(BaseModel):
    id: int
    question_id: int
    question_text: str
    correct_ans: Optional[str] = None
    points: int

    class Config:
        from_attributes = True