const Application = require("../models/Application");
const axios = require("axios");
const Skills = require("../models/Skills");

const geminiUrl = () =>
  `https://generativelanguage.googleapis.com/v1beta/models/${
    process.env.GEMINI_MODEL || "gemini-3.5-flash-lite"
  }:generateContent`;

// ---------- helpers ----------

// Sends a prompt to Gemini and returns the parsed JSON response.
async function askGemini(prompt) {
  if (!process.env.GEMINI_API_KEY) {
    const err = new Error("GEMINI_API_KEY is not configured on the server");
    err.status = 503;
    throw err;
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
    const err = new Error(`AI service error: ${detail}`);
    err.status = 502;
    throw err;
  }

  const text = response.data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    const err = new Error("AI service returned an empty response");
    err.status = 502;
    throw err;
  }

  try {
    // Fallback cleanup in case the model still wraps the JSON in a code fence
    return JSON.parse(text.replace(/```json|```/g, "").trim());
  } catch {
    console.error("Could not parse Gemini response:", text);
    const err = new Error("AI service returned invalid JSON");
    err.status = 502;
    throw err;
  }
}

async function findUserSkills(userId) {
  const userSkills = await Skills.findOne({ user: userId });
  return (userSkills?.skills || []).map((s) => ({
    skill: s.skill,
    proficiency: s.proficiency,
  }));
}

// Finds an application owned by the current user, by id (preferred) or by company + job.
async function findOwnApplication(req) {
  const { applicationId, company, job } = req.body;
  if (applicationId) {
    return Application.findOne({ _id: applicationId, user: req.userId });
  }
  return Application.findOne({ user: req.userId, company, job });
}

const normalize = (s) => String(s).trim().toLowerCase();

function compareSkills(requiredSkills, userSkills) {
  const matchedSkills = [];
  const improveSkills = [];
  const missingSkills = [];

  const userByName = new Map(userSkills.map((s) => [normalize(s.skill), s]));

  requiredSkills.forEach((reqSkill) => {
    const userSkill = userByName.get(normalize(reqSkill.skill));

    if (userSkill) {
      matchedSkills.push(reqSkill.skill);
      if (Number(reqSkill.proficiency) === 1 && userSkill.proficiency < 2) {
        improveSkills.push(reqSkill.skill);
      }
    } else {
      missingSkills.push(reqSkill.skill);
    }
  });

  return { matchedSkills, improveSkills, missingSkills };
}

const sendError = (res, err) =>
  res.status(err.status || 500).json({ message: err.message });

async function extractJobSkills(jobDetails) {
  const prompt = `
    The following is a job description:

    ${jobDetails}

    Extract all the technical and soft skills required for this job. For each skill, indicate if it requires strong proficiency (1 for strong proficiency, 0 for normal proficiency).
    Return a JSON array of objects with "skill" and "proficiency" keys and nothing else. If there are none, return [].
    Example output:
    [{ "skill": "AWS", "proficiency": 1 }, { "skill": "Linux", "proficiency": 0 }]
  `;
  const skills = await askGemini(prompt);
  return Array.isArray(skills) ? skills : [];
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
  const recommendations = await askGemini(prompt);
  return Array.isArray(recommendations) ? recommendations : [];
}

async function interviewPrep(jobDetails) {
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
  const recommendations = await askGemini(prompt);
  return Array.isArray(recommendations) ? recommendations : [];
}

// ---------- CRUD ----------

exports.getApplications = async (req, res) => {
  try {
    const applications = await Application.find({ user: req.userId }).sort({
      deadline: 1,
    });
    res.status(200).json(applications);
  } catch (err) {
    sendError(res, err);
  }
};

exports.addApplication = async (req, res) => {
  const { company, job, jobDetails, deadline, contactInfo } = req.body;
  try {
    if (!company || !job || !jobDetails || !deadline) {
      return res.status(400).json({
        message: "Company, job, job details and deadline are required",
      });
    }

    const application = new Application({
      user: req.userId,
      company,
      job,
      jobDetails,
      deadline,
      contactInfo,
    });

    await application.save();
    res.status(201).json(application);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.updateApplication = async (req, res) => {
  const { applicationId } = req.params;
  const allowed = ["company", "job", "jobDetails", "deadline", "contactInfo"];
  const update = {};
  allowed.forEach((key) => {
    if (req.body[key] !== undefined) update[key] = req.body[key];
  });

  try {
    const updatedDoc = await Application.findOneAndUpdate(
      { _id: applicationId, user: req.userId },
      update,
      { new: true, runValidators: true }
    );

    if (!updatedDoc) {
      return res.status(404).json({ message: "Application not found" });
    }

    res.status(200).json(updatedDoc);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.deleteApplication = async (req, res) => {
  const { applicationId } = req.params;

  try {
    const application = await Application.findOneAndDelete({
      _id: applicationId,
      user: req.userId,
    });

    if (!application) {
      return res.status(404).json({ message: "Application not found" });
    }

    res.status(200).json({ message: "Application deleted successfully" });
  } catch (err) {
    sendError(res, err);
  }
};

// ---------- AI features ----------

exports.SkillAnaylysisForJob = async (req, res) => {
  try {
    const application = await findOwnApplication(req);
    if (!application) {
      return res
        .status(404)
        .json({ message: "Application not found for this job" });
    }

    const [skills, requiredSkills] = await Promise.all([
      findUserSkills(req.userId),
      extractJobSkills(application.jobDetails),
    ]);

    const { matchedSkills, improveSkills, missingSkills } = compareSkills(
      requiredSkills,
      skills
    );

    res.status(200).json({
      message: "Skill gap analysis complete",
      job: application.job,
      company: application.company,
      matchedSkills,
      improveSkills,
      missingSkills,
    });
  } catch (err) {
    sendError(res, err);
  }
};

exports.SkillsRecommedationsForJob = async (req, res) => {
  try {
    const application = await findOwnApplication(req);
    if (!application) {
      return res
        .status(404)
        .json({ message: "Application not found for this job" });
    }

    const [skills, requiredSkills] = await Promise.all([
      findUserSkills(req.userId),
      extractJobSkills(application.jobDetails),
    ]);

    const { missingSkills } = compareSkills(requiredSkills, skills);

    const skillRecommendations = await generateSkillRecommendations(
      application.jobDetails,
      missingSkills
    );

    res.status(200).json({ skillRecommendations });
  } catch (err) {
    sendError(res, err);
  }
};

exports.interviewPrepForJob = async (req, res) => {
  try {
    const application = await findOwnApplication(req);
    if (!application) {
      return res
        .status(404)
        .json({ message: "Application not found for this job" });
    }

    const recommendations = await interviewPrep(application.jobDetails);
    res.status(200).json({ recommendations });
  } catch (err) {
    sendError(res, err);
  }
};
