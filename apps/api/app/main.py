from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import tracks, uploads, users

app = FastAPI(title="EchoGrove API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.middleware("http")
async def add_cross_origin_headers(request, call_next):
    response = await call_next(request)
    response.headers["Cross-Origin-Resource-Policy"] = "cross-origin"
    return response

@app.get("/health")
async def health():
    return {"status": "ok"}

app.include_router(tracks.router)
app.include_router(uploads.router)
app.include_router(users.router)