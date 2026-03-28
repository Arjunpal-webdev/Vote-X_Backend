from fastapi import FastAPI, HTTPException, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import sqlite3
import random
import cv2
import numpy as np
import base64
import os

app = FastAPI(title="VoTe-X Identity Backend")

# Enable CORS for Mobile App Development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Allow all origins for Flutter debugging/simulators
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Database Initialization with robust pathing
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "voters.db")

def init_db():
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    c.execute('''CREATE TABLE IF NOT EXISTS voters 
                 (voter_id TEXT PRIMARY KEY, mobile TEXT, face_model_path TEXT, verified BOOLEAN DEFAULT 0)''')
    
    # Pre-populate with some sample data if empty
    c.execute("SELECT COUNT(*) FROM voters")
    if c.fetchone()[0] == 0:
        c.execute("INSERT INTO voters (voter_id, mobile, face_model_path) VALUES (?, ?, ?)", 
                 ("V123", "0812345678", "faces/v123_ref.jpg"))
    conn.commit()
    conn.close()

init_db()

class LoginRequest(BaseModel):
    voter_id: str
    mobile: str

class OTPRequest(BaseModel):
    voter_id: str
    otp: str

# In-memory storage for OTPs for simplicity
otp_cache = {}

@app.post("/login")
async def login(req: LoginRequest):
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    c.execute("SELECT * FROM voters WHERE voter_id = ? AND mobile = ?", (req.voter_id, req.mobile))
    voter = c.fetchone()
    conn.close()
    
    if not voter:
        raise HTTPException(status_code=401, detail="Invalid Voter ID or Mobile Number")
    
    # Generate OTP
    otp = str(random.randint(100000, 999999))
    otp_cache[req.voter_id] = otp
    print(f"OTP for {req.voter_id}: {otp}") # In real world, send via SMS
    
    return {"status": "OTP sent", "msg": "Development Mode: Check server logs for OTP"}

@app.post("/verify-otp")
async def verify_otp(req: OTPRequest):
    if req.voter_id in otp_cache and otp_cache[req.voter_id] == req.otp:
        return {"status": "Success", "token": "voter_session_xyz"}
    raise HTTPException(status_code=401, detail="Invalid OTP")

@app.post("/verify-face")
async def verify_face(voter_id: str = Form(...), image: UploadFile = File(...)):
    # Read the incoming image
    try:
        data = await image.read()
        nparr = np.frombuffer(data, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        # Liveness detection logic (MediaPipe/OpenCV placeholders)
        # 1. Face alignment
        # 2. Eye blink detection (simulated)
        # 3. Recognition
        
        # Mock Recognition: In production, compare 'img' with 'faces/voter_id_ref.jpg'
        # face_recognizer = cv2.face.LBPHFaceRecognizer_create()
        # face_recognizer.read("model.xml")
        # label, confidence = face_recognizer.predict(gray_img)
        
        # Simulate verification based on simple check
        if img is not None:
             # Basic Liveness - ensure face exists in frame
             face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
             gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
             faces = face_cascade.detectMultiScale(gray, 1.1, 4)
             
             if len(faces) > 0:
                 return {"status": "Verified", "confidence": 0.98}
             else:
                 return {"status": "Failed", "detail": "No face detected"}
                 
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    
    raise HTTPException(status_code=400, detail="Invalid request")

@app.get("/voters")
async def get_voters():
    """Testing endpoint to list all registered voters"""
    conn = sqlite3.connect(DB_PATH)
    c = conn.cursor()
    c.execute("SELECT voter_id, mobile, verified FROM voters")
    rows = c.fetchall()
    conn.close()
    return [{"voter_id": r[0], "mobile": r[1], "verified": bool(r[2])} for r in rows]

if __name__ == "__main__":
    import uvicorn
    # Pre-flight checks
    if not os.path.exists(os.path.join(BASE_DIR, "faces")):
        os.makedirs(os.path.join(BASE_DIR, "faces"))
        print("Created faces/ directory for reference images.")
        
    init_db()
    uvicorn.run(app, host="0.0.0.0", port=8000)
