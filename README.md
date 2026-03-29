#  AI Truth Engine v2.0

**A Multimodal Generative AI System for Detecting Deepfakes and Digital Misinformation**

Built for the **ET GenAI Hackathon — Round 2**

---

##  What it does

AI Truth Engine analyzes digital content across **5 modalities** and tells you if it's fake:

| Modality | What it detects |
|----------|----------------|
|  Image | Deepfake faces, GAN-generated images, EXIF tampering |
|  Video | Frame-level manipulation, lip-sync mismatch, identity flickering |
|  Audio | Synthetic speech, voice cloning, splice artifacts |
|  Text | AI-generated text, misinformation signals |
|  Document | Forged PDFs, metadata tampering |

**Output:** Authenticity Score (0–100) + Risk Level + LLM Explanation + GradCAM Heatmap

---

## 🗂️ Project Structure

```
ai-truth-engine/
├── backend/                  # FastAPI Python backend
│   ├── main.py               # App entry point
│   ├── requirements.txt      # Full ML dependencies
│   ├── requirements-lite.txt # Lightweight (no GPU needed)
│   ├── Dockerfile
│   ├── api/
│   │   ├── routes.py         # Individual modality endpoints
│   │   └── websocket.py      # Live detection WebSocket
│   ├── services/
│   │   ├── fusion_engine.py  # Combines all modality scores
│   │   ├── image_detector.py # EfficientNet + GAN fingerprint + GradCAM
│   │   ├── video_detector.py # Frame analysis + lip-sync
│   │   ├── audio_detector.py # Wav2Vec2 + RawNet2
│   │   ├── text_detector.py  # Misinformation detection
│   │   ├── document_detector.py
│   │   ├── llm_explainer.py  # Mistral-7B explanation
│   │   ├── vector_store.py   # Qdrant similarity search
│   │   └── session_manager.py
│   ├── utils/
│   │   ├── logger.py
│   │   └── storage.py
│   └── models/               # Model weights go here (not in git)
├── frontend/                 # React frontend
│   ├── src/
│   │   ├── App.jsx           # Main dashboard
│   │   └── components/
│   │       ├── UploadPanel.jsx
│   │       ├── ResultsDashboard.jsx
│   │       ├── LiveDetector.jsx
│   │       └── ReportExporter.jsx
│   ├── public/index.html
│   └── package.json
├── docker-compose.yml        # Full stack deployment
├── .env.example              # Environment variables template
└── .gitignore
```

---

## Quick Start (Local)

### Prerequisites
- Python 3.11+
- Node.js 20+
- Git

### 1. Clone the repo
```bash
git clone https://github.com/YOUR_USERNAME/ai-truth-engine.git
cd ai-truth-engine
```

### 2. Start the Backend
```bash
cd backend
python -m venv venv

# Windows:
venv\Scripts\activate
# Mac/Linux:
source venv/bin/activate

pip install -r requirements-lite.txt
uvicorn main:app --reload --port 8000
```
→ API docs: http://localhost:8000/api/docs

### 3. Start the Frontend
```bash
# Open a new terminal
cd frontend
npm install
npm start
```
→ App: http://localhost:3000

---

##  Docker Deployment

```bash
# Run everything with one command
docker-compose up --build
```

Services started:
- Frontend → http://localhost:3000
- Backend API → http://localhost:8000
- Redis → localhost:6379
- Qdrant → localhost:6333

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/analyze/multimodal` | Analyze any combination of modalities |
| POST | `/api/v1/analyze/image` | Image only |
| POST | `/api/v1/analyze/video` | Video only |
| POST | `/api/v1/analyze/audio` | Audio only |
| POST | `/api/v1/analyze/text` | Text only |
| POST | `/api/v1/analyze/document` | Document only |
| WS | `/ws/live/{session_id}` | Real-time live detection |
| GET | `/api/v1/health` | Health check |

### Example API call
```bash
curl -X POST http://localhost:8000/api/v1/analyze/text \
  -d "text=This is a suspicious news article claiming vaccines cause 5G activation"
```

---

##  Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | FastAPI, Python 3.11, Uvicorn |
| ML Models | EfficientNet-B4, Wav2Vec2, RawNet2, Mistral-7B |
| Vector DB | Qdrant |
| Task Queue | Celery + Redis |
| Frontend | React 18, TailwindCSS |
| Live Detection | WebSocket |
| Deployment | Docker, Docker Compose |

---

##  Model Status

| Model | Status | Notes |
|-------|--------|-------|
| Image (EfficientNet) | Stub mode | Add `models/efficientnet_ff++.pth` |
| Video (Frame analysis) | Stub mode | Inherits image model |
| Audio (Wav2Vec2) | Stub mode | Add `models/wav2vec2-anti-spoof/` |
| Audio (RawNet2) | Stub mode | Add `models/rawnet2.pth` |
| LLM (Mistral-7B) | Stub mode | Requires 8GB+ VRAM |
| Text (RoBERTa) | Stub mode | Coming next |

> All detectors work in **stub mode** without model files — great for testing the UI and API.

---

##  Contributing
Pull requests welcome. For major changes, open an issue first.

---

##  License
MIT

Developer Info:-

Institution: Chandigarh University
Developers: Ayush Yadav, Vivek kumar, Arunangshu Roy
Team : Nexus