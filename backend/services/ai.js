const axios = require("axios");

const geminiUrl = () =>
  `https://generativelanguage.googleapis.com/v1beta/models/${
    process.env.GEMINI_MODEL || "gemini-3.5-flash-lite"
  }:generateContent`;

const httpError = (status, message) => {
  const err = new Error(message);
  err.status = status;
  return err;
};

// Sends a prompt to Gemini and returns the parsed JSON response.
async function askGemini(prompt) {
  if (!process.env.GEMINI_API_KEY) {
    throw httpError(503, "GEMINI_API_KEY is not configured on the server");
  }

  let response;
  try {
    response = await axios.post(
      geminiUrl(),
      {
        contents: [{ parts: [{ text: prompt }] }],
        // Ask Gemini to return raw JSON (no ```json fences)
        generationConfig: { responseMimeType: "application/json" },
      },
      {
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY,
        },
        timeout: 60000,
      }
    );
  } catch (error) {
    const detail = error.response?.data?.error?.message || error.message;
    console.error("Gemini request failed:", detail);
    throw httpError(502, `AI service error: ${detail}`);
  }

  const text = response.data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw httpError(502, "AI service returned an empty response");

  try {
    // Fallback cleanup in case the model still wraps the JSON in a code fence
    return JSON.parse(text.replace(/```json|```/g, "").trim());
  } catch {
    console.error("Could not parse Gemini response:", text);
    throw httpError(502, "AI service returned invalid JSON");
  }
}

const asArray = (value) => (Array.isArray(value) ? value : []);

// Skills required by a job description: [{ name, strong }]
async function extractJobSkills(jobDetails) {
  const prompt = `
    The following is a job description:

    ${jobDetails}

    Extract the technical and soft skills this job requires. Use short, common skill names
    (e.g. "React", "Node.js", "SQL", "System design", "Communication").
    Mark "strong": true when the job asks for strong or expert proficiency, otherwise false.
    Return a JSON array of objects with "name" and "strong" keys and nothing else. If there are none, return [].
    Example: [{ "name": "AWS", "strong": true }, { "name": "Linux", "strong": false }]
  `;
  return asArray(await askGemini(prompt))
    .filter((s) => s && typeof s.name === "string" && s.name.trim())
    .map((s) => ({ name: s.name.trim(), strong: Boolean(s.strong) }));
}

// Skills found in resume text: [{ name, level }]
async function extractResumeSkills(resumeText) {
  const prompt = `
    The following is the text of a student's resume:

    ${resumeText.slice(0, 20000)}

    List the skills (languages, frameworks, tools, and important concepts) this person has.
    Use short, common skill names (e.g. "Java", "React", "Docker", "SQL").
    Estimate a level for each from the evidence in the resume: "beginner", "intermediate" or "advanced".
    Return a JSON array of objects with "name" and "level" keys and nothing else. If there are none, return [].
    Example: [{ "name": "Java", "level": "advanced" }, { "name": "Docker", "level": "beginner" }]
  `;
  const levels = ["beginner", "intermediate", "advanced"];
  return asArray(await askGemini(prompt))
    .filter((s) => s && typeof s.name === "string" && s.name.trim())
    .map((s) => ({
      name: s.name.trim(),
      level: levels.includes(s.level) ? s.level : "beginner",
    }));
}

// A 4-step learning plan for one skill: [{ title, days }]
async function generateRoadmapSteps(skill, context) {
  const prompt = `
    Create a short, practical learning roadmap for a student who wants to learn "${skill}"
    to get hired${context ? ` as ${context}` : ""}.
    Give exactly 4 concrete steps, from fundamentals to a small portfolio project.
    Each step should be a single short sentence (under 12 words).
    For each step, also give "days": a realistic number of days from today to finish it (cumulative).
    Return a JSON array of objects with "title" and "days" keys and nothing else.
    Example: [{ "title": "Learn types, interfaces and generics", "days": 4 }]
  `;
  return asArray(await askGemini(prompt))
    .filter((s) => s && typeof s.title === "string" && s.title.trim())
    .slice(0, 4)
    .map((s, i) => ({
      title: s.title.trim(),
      days: Number.isFinite(Number(s.days)) && Number(s.days) > 0 ? Number(s.days) : (i + 1) * 4,
    }));
}

async function generateSkillRecommendations(jobDetails, missingSkills) {
  if (missingSkills.length === 0) return [];

  const prompt = `
    Job Description:
    ${jobDetails}

    Missing Skills:
    ${missingSkills.join(", ")}

    Recommend online courses, tutorials, or certifications for the missing skills above. For each skill, recommend at least one relevant online resource. Include the course name, provider, and a short description.

    Return a JSON array of objects with the keys "skill", "courseName", "provider", and "description". Example:
    [
      { "skill": "AWS", "courseName": "AWS Certified Solutions Architect", "provider": "Udemy", "description": "A comprehensive course to prepare for the AWS Solutions Architect exam." }
    ]
  `;
  return asArray(await askGemini(prompt));
}

async function generateInterviewPrep(jobDetails) {
  const prompt = `
    Job Description:
    ${jobDetails}

    Provide a list of revision and practice question platforms that can help an individual prepare for an interview for the above job description. The platforms should focus on:
    1. Coding practice and problem-solving (e.g., data structures, algorithms)
    2. System design and architecture questions
    3. Behavioral interview preparation (e.g., leadership, teamwork, conflict resolution)
    4. Role-specific practice (e.g., for a software engineer, product manager, or data scientist, etc.)

    Return a JSON array of objects with these keys:
    - "platformName": The name of the platform (e.g., LeetCode)
    - "url": The URL where the platform can be accessed (e.g., https://leetcode.com)
    - "focus": A brief description of the platform's focus
    - "category": One of "Coding", "System Design", "Behavioral", "Role-specific", "Mock Interviews"
  `;
  return asArray(await askGemini(prompt));
}

module.exports = {
  askGemini,
  httpError,
  extractJobSkills,
  extractResumeSkills,
  generateRoadmapSteps,
  generateSkillRecommendations,
  generateInterviewPrep,
};
