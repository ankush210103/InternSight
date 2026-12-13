# Intern Sight 🚀

**Full-Stack Job Preparation Platform | Built with the MERN Stack**

> A smart, AI-powered job preparation and application tracking tool that empowers students and job seekers to visualize their skill growth and stay interview-ready.

---

## 🌐 Live Demo

🔗 [Intern Sight](http://marvelous-nougat-fb7e17.netlify.app)

---

## 🛠️ Tech Stack

- **Frontend:** React.js, Chart.js, Tailwind CSS  
- **Backend:** Node.js, Express.js  
- **Database:** MongoDB  
- **Authentication:** JWT (JSON Web Tokens)  
- **AI Integration:** Large Language Models (LLMs)

---

## ✨ Features

- 🔐 **Secure Auth & APIs**  
  Implements **JWT-based authentication** and **RESTful APIs** for safe, seamless interaction between frontend and backend.

- 🤖 **AI-Powered Insights**  
  Leverages **LLMs** to:
  - Analyze job descriptions  
  - Recommend relevant skills  
  - Suggest personalized learning resources  
  - Generate interview questions

- 📊 **Visual Skill Progress Tracking**  
  Interactive charts and graphs display a user's progress in various skill domains, making improvement tangible and motivating.

- 📁 **Application Pipeline**  
  A Kanban board (Applied → Online test → Interview → Offer, plus Rejected) with drag and drop, stats (total, this week, response rate, interviews) and reminders to follow up or prepare for upcoming rounds.

- 👤 **Career Profile**  
  Target roles, links, projects and skills. Upload a PDF resume and the AI extracts your skills and levels. A profile strength meter suggests what to add next.

- 🎯 **Job Readiness**  
  Each saved job description is analysed once by the AI. Readiness per target role = share of required skills you already have; the top missing skills come from a MongoDB aggregation across your saved jobs.

- 🗺️ **Learning Roadmaps**  
  One click generates a 4-step plan for a missing skill, with due dates and checkboxes that save your progress.

---

## 🧠 Learning Highlights

- Implemented secure, role-based authentication with JWT
- Used OpenAI/GPT-based models for job-skill mapping and question generation
- Designed a fully responsive UI with modern design aesthetics
- Developed dynamic data visualizations using Chart.js

---


## Running locally

Requirements: Node.js 18+, MongoDB (local install or an Atlas connection string), and a Gemini API key from https://aistudio.google.com/apikey.

```bash
# Backend (http://localhost:5000)
cd backend
cp .env.example .env      # then fill in MONGO_URI, JWT_SECRET, GEMINI_API_KEY
npm install
npm run dev               # or: npm start

# Frontend (http://localhost:3000), in a second terminal
cd frontend
npm install
npm start
```

### Configuration

| Where | Variable | Purpose |
|---|---|---|
| backend/.env | `MONGO_URI` | MongoDB connection string |
| backend/.env | `JWT_SECRET` | Secret for signing login tokens |
| backend/.env | `CLIENT_URL` | Allowed frontend origin(s) for CORS, comma-separated |
| backend/.env | `GEMINI_API_KEY` / `GEMINI_MODEL` | Google Gemini credentials and model (default `gemini-3.5-flash-lite`) |
| backend/.env | `NODE_ENV` | Set to `production` when deployed (enables secure cross-site cookies) |
| frontend env | `REACT_APP_API_URL` | Backend base URL (default `http://localhost:5000`) |

### Deploying

- **Backend** (e.g. Render): root directory `backend`, start command `npm start`. Set the env vars above, with `NODE_ENV=production` and `CLIENT_URL` set to your frontend URL.
- **Frontend** (e.g. Netlify): base directory `frontend`, build command `npm run build`, publish directory `frontend/build`. Set `REACT_APP_API_URL` to the backend URL. The GitHub Actions workflow deploys automatically if `NETLIFY_AUTH_TOKEN` and `NETLIFY_SITE_ID` secrets are set; set `REACT_APP_API_URL` as a repository variable.
