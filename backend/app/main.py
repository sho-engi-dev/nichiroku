from fastapi import FastAPI

from app.routers.auth import router as auth_router

app = FastAPI(title="日録 API")
app.include_router(auth_router)
