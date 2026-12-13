# InternSight 🚀

**An AI-powered internship and job tracker that shows students exactly which skills to learn next.**

[![Live demo](https://img.shields.io/badge/demo-insight--intern.netlify.app-6d4aff)](https://insight-intern.netlify.app)
![React](https://img.shields.io/badge/React-18-61dafb?logo=react&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=node.js&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47a248?logo=mongodb&logoColor=white)
![Gemini](https://img.shields.io/badge/AI-Google%20Gemini-4285f4?logo=google&logoColor=white)

InternSight is a full-stack MERN application. Students save the jobs they apply to and track them on a board. An LLM reads each job description and the student's resume, and the app turns the gap between them into a readiness score and a step-by-step learning plan.

🔗 **Live demo:** https://insight-intern.netlify.app
(The free backend sleeps when idle, so the first request can take up to a minute.)

---

## Contents

- [Features](#features)
- [How it works](#how-it-works)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Data model](#data-model)
- [API reference](#api-reference)
- [Project structure](#project-structure)
- [Running locally](#running-locally)
- [Deployment](#deployment)

---

## Features

| Feature | What the student gets |
|---|---|
| 📋 **Application pipeline** | A drag-and-drop board: Applied → Online test → Interview → Offer, plus a Rejected list. Shows total applied, this week, response rate and interviews, with reminders to follow up or prepare for the next round. |
| 👤 **Career profile** | Degree, college, graduation year, city, target roles, links and projects in one place, with a profile strength meter that says what to add next. |
| 📄 **Resume parsing** | Upload a PDF resume and the AI fills in your skills with a level for each (beginner, intermediate, advanced). |
| 🤖 **Job description analysis** | When you save an application, the AI extracts the skills the job asks for and flags the ones that need strong proficiency. |
| 🎯 **Job readiness** | A readiness percentage for each target role, and your top missing skills ranked by how many of your saved jobs ask for them. |
| 🗺️ **Learning roadmaps** | One click turns a missing skill into a 4-step plan with due dates. Checkboxes save your progress. |
| 🧠 **Per-job AI tools** | For any application: a skill gap analysis, course recommendations for missing skills, and interview prep resources. |
| 🔐 **Accounts** | Register and log in. Every user sees only their own data. |

---

## How it works

### 1. Authentication and security
- Passwords are hashed with **bcryptjs** (10 salt rounds). Accounts are matched by email in lowercase, and login returns the same message for an unknown email or a wrong password, so accounts can't be discovered.
- Login issues a **JWT** that lasts 1 hour. It is sent two ways:
  - as an **httpOnly cookie**: `SameSite=None; Secure` in production, because the frontend and backend are on different domains;
  - in the response body, which the frontend sends back as an `Authorization: Bearer` header. This keeps login working in browsers that block third-party cookies.
- An `auth` middleware protects every data route and gets the user from the token, never from a user ID sent by the client. Every query is scoped to that user.
- Mongoose's **`sanitizeFilter`** blocks NoSQL injection: objects such as `{"$gt": ""}` in user input are neutralized. Queries written by the server mark their own operators with `mongoose.trusted()`.
- **CORS** allows only the origins listed in `CLIENT_URL`, with credentials.
- The server refuses to start if required settings (`MONGO_URI`, `JWT_SECRET`) are missing, and says which ones.

### 2. Application pipeline
- Each application has a `status` (`applied`, `online_test`, `interview`, `offer`, `rejected`) and a `statusHistory` with a timestamp for every change.
- The board uses the browser's **native HTML5 drag and drop**; no library is needed. A drop updates the UI immediately and calls `PATCH /api/applications/:id/status`; if the server refuses, the card moves back. Opening a card offers the same change through a dropdown, for keyboard and touch users.
- The stats come from a single **MongoDB `$facet` aggregation**. It returns counts per status, applications from the last 7 days, and how many have "heard back". The response rate counts any application whose history moved past "applied", including rejections that came after an online test or interview.
- **Reminders:** a new application gets a `followUpOn` date 7 days after applying, which is cleared once it moves forward. Rounds and tests stored in `nextEvent` show up when they are within the next 7 days.

### 3. AI job description analysis
- All LLM calls go through `backend/services/ai.js`, which calls the **Google Gemini REST API** with `responseMimeType: "application/json"` so the model returns plain JSON.
- When an application is saved, Gemini extracts its required skills as `[{ name, strong }]`. Each skill also stores a normalized `key` (lowercase, with spaces and punctuation removed), so "Node.js", "node js" and "NodeJS" all match.
- The analysis runs **once, on save**, rather than every time a page loads. If the AI fails, the application is still saved; a backlog endpoint (`POST /api/applications/extract-skills`) analyses it later. The Readiness page calls that endpoint automatically.

### 4. Career profile and resume parsing
- Resumes are uploaded with **multer** using memory storage: PDF only, at most 5 MB, and **never written to disk**.
- **pdf-parse** extracts the text. Gemini then returns `[{ name, level }]`, which is merged into the user's skills. Skills from the resume are marked `source: "resume"`, and a skill the student entered or edited by hand is never overwritten.
- The **profile strength** score is a weighted checklist: resume 20, skills (3 or more) 20, a project 20, a target role 15, college details 10, GitHub 10, LinkedIn or LeetCode 5. The hint suggests the two most valuable items still missing.

### 5. Job readiness
- **Readiness for a role** = the number of required skills you have ÷ the number of required skills, counted across the saved jobs tagged with that role (rejected jobs excluded).
- **Top missing skills** come from a MongoDB aggregation pipeline:

```js
Application.aggregate([
  { $match: { user, status: { $ne: "rejected" }, skillsExtractedAt: { $exists: true } } },
  { $unwind: "$requiredSkills" },
  { $match: { "requiredSkills.key": { $nin: userSkillKeys } } },   // skip skills you have
  { $group: { _id: "$requiredSkills.key", name: { $first: "$requiredSkills.name" }, count: { $sum: 1 } } },
  { $sort: { count: -1, name: 1 } },
  { $limit: 5 },
]);
```

### 6. Learning roadmaps
- One Gemini call per skill returns 4 steps, from basics to a portfolio project. Each step comes with a cumulative number of days, which the server turns into due dates.
- Roadmaps have a **unique index on `(user, skillKey)`**, so asking twice returns the existing plan instead of creating a duplicate. Checking a step calls `PATCH /api/roadmaps/:id/steps/:stepId`, and the UI updates before the server confirms.

### 7. Frontend and UI
- **React 18** with **React Router 7**. Pages that need a login are wrapped in a `Protected` route.
- A single **Axios client** (`src/services/api.js`) adds the base URL, cookies and Bearer token to every request. When the server answers 401, it logs the user out everywhere in the app.
- A **custom CSS design system**, with no UI library:
  - color tokens, a violet-to-cyan brand gradient, and a color for each pipeline stage;
  - SVG progress rings, numbers that count up, shimmering loading placeholders, and staggered entrance animations;
  - all animation switches off when the system "reduce motion" setting is on.
- Accessibility: keyboard-operable cards and dialogs (Escape closes them), progress bars and rings described for screen readers, and visible focus rings.

### 8. Data migration
On startup, `config/migrate.js` runs idempotent migrations. Applications created before the pipeline existed are set to "applied", and skills from the old `skills` collection, stored as 0/1/2, move onto the user as beginner/intermediate/advanced.

---

## Tech stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, React Router 7, Axios, Create React App (react-scripts 5), custom CSS design system, inline SVG icons |
| **Backend** | Node.js (20.16+), Express 4, Mongoose 8, JSON Web Tokens, bcryptjs, cookie-parser, cors, multer 2, pdf-parse 2, dotenv |
| **Database** | MongoDB Atlas (aggregation pipelines, unique and compound indexes) |
| **AI** | Google Gemini API (`gemini-3.5-flash-lite` by default) with JSON output mode |
| **Hosting** | Netlify (frontend, built from `netlify.toml`), Render (backend) |
| **CI** | GitHub Actions: installs and builds the frontend and backend on every push and pull request |

---

## Architecture

```mermaid
flowchart LR
    U[Browser] -->|React app| N[Netlify<br/>static frontend]
    U -->|"REST + JWT (cookie / Bearer)"| R[Render<br/>Express API]
    R -->|Mongoose| M[(MongoDB Atlas)]
    R -->|JSON prompts| G[Google Gemini API]
    R -->|pdf-parse, in memory| P[Uploaded resume PDF]
```

---

## Data model

| Collection | Key fields |
|---|---|
| **User** | name, email, password hash · college, degree, gradYear, location · `targetRoles[]` · `links{github, linkedin, leetcode, portfolio}` · `skills[{name, level, source, addedAt}]` · `projects[{title, techStack[], link}]` · resumeFileName, resumeUploadedAt |
| **Application** | user · company, job, role, jobDetails, contactInfo, appliedOn · `status` + `statusHistory[]` · `requiredSkills[{name, key, strong}]`, skillsExtractedAt · `nextEvent{label, date}`, followUpOn, notes |
| **Roadmap** | user, skill, skillKey (unique per user) · `steps[{title, dueDate, done}]` |

---

## API reference

All routes except register and login require authentication.

| Method | Route | Purpose |
|---|---|---|
| POST | `/api/users/register` | Create an account |
| POST | `/api/users/login` | Log in (sets cookie, returns token) |
| POST | `/api/users/logout` | Clear the auth cookie |
| GET / PUT | `/api/profile` | Read or update the career profile (returns the strength score) |
| POST | `/api/profile/resume` | Upload a PDF resume (`multipart/form-data`, field `resume`) |
| GET / POST / PUT / DELETE | `/api/skills` | List, add, change the level of, or remove a skill |
| GET / POST | `/api/applications` | List or add applications (adding extracts the required skills) |
| GET | `/api/applications/summary` | Board stats and reminders |
| PUT / DELETE | `/api/applications/:id` | Edit or delete an application |
| PATCH | `/api/applications/:id/status` | Move an application to another stage |
| POST | `/api/applications/extract-skills` | Analyse applications that have no extracted skills yet |
| POST | `/api/applications/skillAnalysis` | Matched, to-improve and missing skills for one job |
| POST | `/api/applications/skillRecommendations` | Courses for the missing skills |
| POST | `/api/applications/interviewPrep` | Interview prep platforms for the job |
| GET | `/api/readiness` | Readiness per role, top missing skills and roadmaps |
| GET / POST | `/api/roadmaps` | List roadmaps, or generate one for a skill |
| PATCH | `/api/roadmaps/:id/steps/:stepId` | Mark a step done or not done |
| DELETE | `/api/roadmaps/:id` | Remove a roadmap |
| GET | `/api/health` | Health check |

---

## Project structure

```
InternSight/
├── backend/
│   ├── config/        # MongoDB connection and startup migrations
│   ├── controllers/   # route handlers: users, profile, skills, applications, readiness, roadmaps
│   ├── middleware/    # JWT auth
│   ├── models/        # Mongoose schemas: User, Application, Roadmap (+ legacy Skills)
│   ├── routes/        # Express routers
│   ├── services/ai.js # all Gemini prompts and calls
│   ├── utils/         # skill-name matching, profile strength
│   └── server.js      # app setup, CORS, env checks
├── frontend/
│   └── src/
│       ├── components/  # UI kit (stat cards, rings, skeletons), icons, application modal
│       ├── pages/       # Home (board), Profile, Readiness, Add, Login, Register
│       ├── services/    # Axios API client and auth calls
│       ├── utils/       # date and status formatting
│       └── App.css      # design system
├── netlify.toml         # Netlify build settings
└── .github/workflows/   # CI
```

---

## Running locally

**Requirements:** Node.js 20.16 or newer, MongoDB (a local install or an Atlas connection string), and a Gemini API key from https://aistudio.google.com/apikey.

```bash
# Backend: http://localhost:5000
cd backend
cp .env.example .env      # then fill in MONGO_URI, JWT_SECRET and GEMINI_API_KEY
npm install
npm run dev               # auto-restarts on changes; use npm start in production

# Frontend: http://localhost:3000 (in a second terminal)
cd frontend
npm install
npm start
```

### Configuration

| Where | Variable | Purpose |
|---|---|---|
| `backend/.env` | `MONGO_URI` | MongoDB connection string (required) |
| `backend/.env` | `JWT_SECRET` | Long random string for signing login tokens (required) |
| `backend/.env` | `GEMINI_API_KEY` | Google Gemini API key (needed for AI features) |
| `backend/.env` | `GEMINI_MODEL` | Gemini model (default `gemini-3.5-flash-lite`) |
| `backend/.env` | `CLIENT_URL` | Allowed frontend origin(s) for CORS, comma-separated |
| `backend/.env` | `NODE_ENV` | `production` when deployed (secure cross-site cookies) |
| frontend env | `REACT_APP_API_URL` | Backend base URL (default `http://localhost:5000`) |

`.env` files are git-ignored. Never commit real keys; copy `backend/.env.example` instead.

---

## Deployment

- **Frontend: Netlify.** Connect the repository. `netlify.toml` sets the build (base `frontend`, command `npm run build`, publish `build`), the backend URL, and a single-page-app redirect so links like `/profile` work.
- **Backend: Render** (or any Node host). Root directory `backend`, build command `npm install`, start command `npm start`. Set the variables above, with `NODE_ENV=production` and `CLIENT_URL` set to the frontend URL. Atlas must allow connections from the host (Network Access).
- **CI: GitHub Actions** installs and builds both apps on every push and pull request to `main`.
