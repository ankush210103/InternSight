Link :- http://marvelous-nougat-fb7e17.netlify.app

Register and Login 

Add applications and skill to see the ai generaterate result on the below topic

Skill gap analysis: Based on job descriptions, the platform analyses which skills the student is missing or needs to improve.

Skill recommendations: Suggest relevant courses, tutorials, or certifications based on missing skills.

Progress visualisation: Track skills gained over time, visualised in charts and graphs that show the student's growth.

Interview preparation: The platform provides curated resources and practice questions tailored to the job description.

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
