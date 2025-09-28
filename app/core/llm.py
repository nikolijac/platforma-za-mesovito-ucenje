from typing import Annotated
from fastapi import Depends
from langchain_openai import ChatOpenAI

from app.core.config import settings

gpt_llm = ChatOpenAI(
    model_name=settings.OPENAI.MODEL_NAME,
    temperature=settings.OPENAI.TEMPERATURE,
    openai_api_key=settings.OPENAI.API_KEY,
    max_retries=2,
)

def get_gpt_llm():
    return gpt_llm

GPTLLMDep = Annotated[ChatOpenAI, Depends(get_gpt_llm)]
