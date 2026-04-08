# 🛡️ A Social Media with Cyberbullying Prevention

A comprehensive platform designed to detect and prevent cyberbullying in real-time using advanced machine learning and hybrid detection techniques. This project combines a modern React frontend with an intelligent Python-based backend API to create a safer social media experience.

## 📋 Table of Contents

- [Features](#features)
- [Project Structure](#project-structure)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Running the Project](#running-the-project)
- [API Documentation](#api-documentation)
- [Architecture](#architecture)
- [Contributing](#contributing)
- [License](#license)

## ✨ Features

### 🎯 Core Features
- **Real-time Cyberbullying Detection**: Multi-layer detection system combining ML models and rule-based approaches
- **Hybrid Detection Engine**: 
  - Machine Learning models (Random Forest, SVM, Logistic Regression)
  - Word-based abuse detection with dictionary matching
  - Fuzzy matching for obfuscated abuse terms
  - Contextual phrase detection
  - Multi-language support
- **Social Media Platform**: 
  - Chat functionality
  - Post creation and interaction
  - User profiles and follow requests
  - Story viewer
  - Search functionality
- **Content Moderation**: Automatic flagging and review system for suspicious content
- **Real-time Scoring**: Toxicity scoring for content analysis
- **Action-based Response**: Automatic blocking or review flagging based on severity

### 🔧 Technical Features
- **Firebase Integration**: Authentication and real-time database
- **RESTful API**: FastAPI backend with comprehensive endpoints
- **Responsive UI**: Tailwind CSS styling with Lucide React icons
- **Type Safety**: Full TypeScript implementation
- **CORS Enabled**: Cross-origin request support for development

## 📁 Project Structure

```
cyberbullying-api/
├── api/
│   └── main.py                 # FastAPI application entry point
├── data/
│   ├── abusive_words.txt       # Dictionary of abusive terms
│   ├── context_phrases.txt     # Contextual harmful phrases
│   └── harassment_phrases.txt  # Harassment-specific phrases
├── database/
│   └── database.py             # Database connection and operations
├── detection/
│   ├── hybrid_model.py         # ML-based prediction model
│   ├── moderation_engine.py    # Main moderation pipeline
│   ├── phrase_detector.py      # Phrase-based detection
│   ├── text_preprocessing.py   # Text cleaning and preprocessing
│   └── word_detector.py        # Dictionary-based word detection
├── models/
│   ├── lr_model.pkl            # Logistic Regression model
│   ├── rf_model.pkl            # Random Forest model
│   ├── svm_model.pkl           # Support Vector Machine model
│   └── tfidf.pkl               # TF-IDF vectorizer
├── training/
│   └── train_models.py         # Model training script
├── retraining/
│   └── retrain_model.py        # Model retraining with new data
└── requirements.txt            # Python dependencies

Frontend/
├── src/
│   ├── components/
│   │   ├── ChatView.tsx        # Chat interface
│   │   ├── PostCard.tsx        # Post display component
│   │   ├── ProfileView.tsx     # User profile
│   │   ├── SearchView.tsx      # Search functionality
│   │   ├── StoryViewer.tsx     # Story viewing interface
│   │   ├── FollowRequestsView.tsx   # Follow request management
│   │   ├── Layout.tsx          # App layout wrapper
│   │   ├── FirebaseProvider.tsx # Firebase context provider
│   │   └── ErrorBoundary.tsx   # Error handling component
│   ├── firebase.ts             # Firebase configuration
│   ├── types.ts                # TypeScript type definitions
│   ├── App.tsx                 # Main application component
│   └── main.tsx                # Entry point
├── package.json
├── vite.config.ts
├── tsconfig.json
└── README.md
```

## 🛠️ Tech Stack

### Backend
- **Framework**: FastAPI
- **Language**: Python 3.x
- **ML Libraries**: scikit-learn, PyTorch, Transformers
- **Server**: Uvicorn
- **Languages**: English, multi-language support via langdetect

### Frontend
- **Framework**: React 19
- **Language**: TypeScript 5.8
- **Build Tool**: Vite 6
- **Styling**: Tailwind CSS 4
- **UI Components**: Lucide React, Motion
- **Backend**: Firebase 12
- **AI Integration**: Google GenAI
- **Routing**: React Router v7

## 📦 Prerequisites

### Backend Requirements
- Python 3.8 or higher
- pip (Python package manager)

### Frontend Requirements
- Node.js (v16 or higher)
- npm (v8 or higher)

## 🚀 Installation

### Backend Setup

1. Navigate to the backend directory:
```bash
cd cyberbullying-api
```

2. Create a virtual environment (recommended):
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

3. Install dependencies:
```bash
pip install -r requirements.txt
```

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd Frontend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env.local` file with your configurations:
```bash
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_auth_domain
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
VITE_GEMINI_API_KEY=your_gemini_api_key
```

## 🎯 Running the Project

### Start the Backend API

```bash
cd cyberbullying-api
python -m uvicorn api.main:app --reload
```

The API will be available at: `http://localhost:8000`
API Documentation (Swagger UI): `http://localhost:8000/docs`

### Start the Frontend

```bash
cd Frontend
npm run dev
```

The frontend will be available at: `http://localhost:3000`

### Build for Production

**Backend**: Use a production-grade server like Gunicorn:
```bash
pip install gunicorn
gunicorn -w 4 -b 0.0.0.0:8000 api.main:app
```

**Frontend**: Build the optimized bundle:
```bash
npm run build
npm run preview
```

## 📡 API Documentation

### Predict Endpoint

**Endpoint**: `POST /predict`

**Description**: Analyzes text for cyberbullying content

**Request Body**:
```json
{
  "text": "Your text to analyze"
}
```

**Response**:
```json
{
  "text": "Your text to analyze",
  "language": "en",
  "prediction": "CYBERBULLYING|POTENTIAL_BULLYING|CLEAN",
  "toxicity_score": 0.85,
  "action": "BLOCK|REVIEW|ALLOW"
}
```

**Prediction Types**:
- `CYBERBULLYING`: Strong abuse detected - action: BLOCK
- `POTENTIAL_BULLYING`: Moderate abuse detected - action: REVIEW
- `CLEAN`: No abuse detected - action: ALLOW

**Toxicity Score**: 0.0 (clean) to 1.0 (highly toxic)

## 🏗️ Architecture

### Detection Pipeline

The moderation engine uses a multi-layered approach:

1. **Language Detection**: Identifies the language of input text
2. **Hybrid ML Prediction**: Uses trained ML models for general toxicity scoring
3. **Abuse Level Detection**: 
   - Level 3: Strong abuse (dictionary match)
   - Level 2: Moderate abuse (fuzzy match)
   - Level 1: Potential abuse
4. **Phrase Detection**: Checks for contextual harmful phrases
5. **Final Scoring**: Combines all signals for final decision

### Detection Methods

- **Word Detection**: Exact and fuzzy matching against abuse dictionaries
- **ML Models**: Trained on labeled datasets using scikit-learn
- **Phrase Detection**: Contextual phrase analysis
- **Language Support**: Multi-language toxicity detection

## 📚 Data Files

The system uses three main data sources:

- **abusive_words.txt**: Core abusive terms dictionary
- **harassment_phrases.txt**: Specific harassment-related phrases
- **context_phrases.txt**: Contextual phrases that may be harmful

These files are used for dictionary-based detection and can be updated to improve accuracy.

## 🔄 Model Training

To retrain models with new data:

```bash
cd cyberbullying-api
python training/train_models.py
```

To perform incremental retraining:

```bash
python retraining/retrain_model.py
```

## 🔐 Security Considerations

- CORS is enabled for development (restrict in production)
- Firebase authentication recommended for user management
- Input validation on all API endpoints
- Rate limiting recommended for production
- Use HTTPS in production

## 📝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🤝 Support

For issues, questions, or suggestions, please open an issue on the GitHub repository.

## 🎓 Project Status

This is an active learning/development project. The models and detection methods are continuously being improved through iterative training and feedback.

---

**Happy coding! Together, we can make social media safer. 🛡️**
