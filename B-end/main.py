from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import tensorflow as tf
import numpy as np
from tensorflow.keras.applications.mobilenet_v2 import preprocess_input
from PIL import Image, UnidentifiedImageError
import json
from pymongo import MongoClient
from datetime import datetime, timedelta
import uuid
import os
from typing import Optional
from collections import Counter
import logging
import hashlib

app = FastAPI()

app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")
# CORS

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO)


# CONFIG

MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017/")
MAX_FILE_SIZE = 5 * 1024 * 1024  # 5MB


# DB

client = MongoClient(MONGO_URI)
db = client["skin_ai"]
collection = db["predictions"]

collection.create_index("user_id")
collection.create_index("timestamp")


# PATHS

BASE_DIR = os.path.dirname(__file__)
SHARED_MODEL_DIR = os.path.join(BASE_DIR, "..", "shared", "models")


# LOAD MODEL

def load_latest_model():
    latest_file = os.path.join(SHARED_MODEL_DIR, "latest_model.txt")

    with open(latest_file) as f:
        path = f.read().strip()

    print(f"🔄 Loading model: {path}")
    return tf.keras.models.load_model(path)

model = load_latest_model()


# LOAD CLASSES

with open(os.path.join(SHARED_MODEL_DIR, "classes.json")) as f:
    class_map = json.load(f)

idx_to_class = {v: k for k, v in class_map.items()}


# PREPROCESS

def preprocess(image: Image.Image):
    image = image.convert("RGB").resize((224, 224))
    image = preprocess_input(np.array(image, dtype=np.float32))
    return np.expand_dims(image, axis=0)


# PREDICT API

@app.post("/predict")
async def predict(file: UploadFile = File(...), user_id: str = Form(...)):
    try:
        contents = await file.read()

        if len(contents) > MAX_FILE_SIZE:
            raise HTTPException(400, "File too large")

        if file.content_type not in ["image/jpeg", "image/png"]:
            raise HTTPException(400, "Invalid file type")

        # Rate limit
        recent = collection.count_documents({
            "user_id": user_id,
            "timestamp": {"$gte": datetime.utcnow() - timedelta(minutes=1)}
        })

        if recent > 10:
            raise HTTPException(429, "Too many requests")

        # Duplicate check
        file_hash = hashlib.md5(contents).hexdigest()

        existing = collection.find_one({
            "user_id": user_id,
            "file_hash": file_hash
        })

        if existing:
            return {
                "message": "Duplicate image",
                "prediction": existing["prediction"],
                "confidence": existing["confidence"]
            }

        # Save file
        os.makedirs("uploads", exist_ok=True)
        filename = f"uploads/{uuid.uuid4()}.jpg"

        with open(filename, "wb") as f:
            f.write(contents)

        # Load image
        try:
            image = Image.open(filename).convert("RGB")
        except UnidentifiedImageError:
            raise HTTPException(400, "Invalid image")

        # Predict
        pred = model.predict(preprocess(image), verbose=0)

        confidence = float(np.max(pred))
        label = idx_to_class[int(np.argmax(pred))]

        final_prediction = label if confidence >= 0.7 else "Uncertain"
        skin_score = round((1 - confidence) * 100, 2)

        timestamp = datetime.utcnow()

        record = {
            "user_id": user_id,
            "prediction": final_prediction,
            "confidence": confidence,
            "skin_score": skin_score,
            "file_hash": file_hash,
            "image_path": filename,
            "timestamp": timestamp
        }
        
        safe_record = {
            "user_id": user_id,
            "prediction": final_prediction,
            "confidence": confidence,
            "skin_score": skin_score,
            "image_path": filename,
            "timestamp": timestamp.isoformat()
        }

        collection.insert_one(record)

        return {
            "success": True,
            "data": safe_record
        }

    except HTTPException:
        raise
    except Exception as e:
        logging.error(str(e))
        raise HTTPException(500, "Internal Server Error")


# HISTORY

@app.get("/history")
def get_history(user_id: str):
    data = list(
        collection.find({"user_id": user_id})
        .sort("timestamp", -1)
    )

    for d in data:
        d["_id"] = str(d["_id"])

    return data


# PROGRESS

@app.get("/progress")
def get_progress(user_id: str, limit: int = 10):
    data = list(
        collection.find({"user_id": user_id}, {"_id": 0})
        .sort("timestamp", -1)
        .limit(limit)
    )

    if len(data) < 3:
        return {"status": "insufficient_data"}

    data = list(reversed(data))

    valid = [d for d in data if d["prediction"] != "Uncertain"]

    if len(valid) < 2:
        return {"status": "insufficient_valid_data"}

    main = Counter([d["prediction"] for d in valid]).most_common(1)[0][0]

    filtered = [d for d in valid if d["prediction"] == main]

    if len(filtered) < 2:
        return {"status": "insufficient_condition_data"}

    confidences = [d["confidence"] for d in filtered]

    deltas = [
        confidences[i] - confidences[i - 1]
        for i in range(1, len(confidences))
    ]

    avg_trend = float(np.mean(deltas))

    status = "stable"
    if avg_trend < -0.03:
        status = "improving"
    elif avg_trend > 0.03:
        status = "worsening"

    return {
        "user_id": user_id,
        "condition": main,
        "status": status,
        "avg_trend": avg_trend,
        "confidence_series": confidences
    }


# RELOAD MODEL

@app.post("/reload-model")
def reload_model():
    global model
    model = load_latest_model()
    return {"message": "Model reloaded"}