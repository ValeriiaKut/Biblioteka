# main.py
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from database import Base, engine
from routers import books

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Biblioteka API", version="1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(books.router)

app.mount("/", StaticFiles(directory="static", html=True), name="static")