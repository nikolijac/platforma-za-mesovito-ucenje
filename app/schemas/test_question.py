from pydantic import BaseModel


class TestQuestion(BaseModel):
    test_id: int
    question_id: int
    answered: bool
    points_scored: int

    class Config:
        from_attributes = True