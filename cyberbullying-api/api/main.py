from fastapi import FastAPI
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware

from detection.moderation_engine import moderation_pipeline

app = FastAPI(title="Cyberbullying Detection Platform")

# Enable CORS so React can call this API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # allow all origins (good for development)
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class Comment(BaseModel):
    text: str


@app.post("/predict")
def predict(comment: Comment):
    result = moderation_pipeline(comment.text)
    return result