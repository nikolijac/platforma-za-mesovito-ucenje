from fastapi import APIRouter

from app.api.routes import roles, users, auth, tests, questions, statistics

api_router = APIRouter()

api_router.include_router(roles.router)
api_router.include_router(users.router)
api_router.include_router(auth.router)
api_router.include_router(tests.router)
api_router.include_router(questions.router)
api_router.include_router(statistics.router)