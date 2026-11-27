from fastapi import FastAPI

from app.routers import tracks, uploads, users

app = FastAPI(title="EchoGrove API", version="0.1.0")

@app.get("/health")
async def health():
    return {"status": "ok"}

app.include_router(tracks.router)
app.include_router(uploads.router)
app.include_router(users.router)