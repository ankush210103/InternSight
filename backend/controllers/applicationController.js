const mongoose = require("mongoose");
const Application = require("../models/Application");
const User = require("../models/User");
const ai = require("../services/ai");
const { skillKey } = require("../utils/skills");

const { STATUSES } = Application;
// The server enables mongoose sanitizeFilter, so operator objects written here
// (not taken from user input) must be marked as trusted.
const trusted = mongoose.trusted;
const DAY = 24 * 60 * 60 * 1000;
const FOLLOW_UP_AFTER_DAYS = 7;

const sendError = (res, err) =>
  res.status(err.status || 500).json({ message: err.message });

const toDate = (v) => {
  if (v === null || v === "") return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? undefined : d;
};

// Runs the LLM over the job description and stores the result on the application.
// Never throws: a failed extraction must not block saving the application.
async function extractAndStoreSkills(application) {
  try {
    const skills = await ai.extractJobSkills(application.jobDetails);
    const seen = new Set();
    application.requiredSkills = skills
      .map((s) => ({ name: s.name, key: skillKey(s.name), strong: s.strong }))
      .filter((s) => s.key && !seen.has(s.key) && seen.add(s.key));
    application.skillsExtractedAt = new Date();
    return null;
  } catch (err) {
    console.error(`Skill extraction failed for application ${application._id}:`, err.message);
    return err.message;
  }
}

// Applies the editable fields from a request body onto an application document
function applyFields(application, body) {
  ["company", "job", "jobDetails", "contactInfo", "notes", "role"].forEach((f) => {
    if (body[f] !== undefined) application[f] = typeof body[f] === "string" ? body[f].trim() : body[f];
  });
  ["deadline", "appliedOn", "followUpOn"].forEach((f) => {
    if (body[f] !== undefined) {
      const d = toDate(body[f]);
      if (d !== undefined) application[f] = d;
    }
  });
  if (body.nextEvent !== undefined) {
    const ev = body.nextEvent || {};
    const date = toDate(ev.date);
    application.nextEvent = date
      ? { label: (ev.label || "").trim() || undefined, date }
      : undefined;
  }
}

function setStatus(application, status) {
  if (application.status === status) return;
  application.status = status;
  application.statusHistory.push({ status, changedAt: new Date() });
  // A follow-up reminder only makes sense while waiting to hear back
  if (status !== "applied") application.followUpOn = undefined;
}

// ---------- CRUD ----------

// GET /api/applications
exports.getApplications = async (req, res) => {
  try {
    const applications = await Application.find({ user: req.userId }).sort({ appliedOn: -1 });
    res.json(applications);
  } catch (err) {
    sendError(res, err);
  }
};

// POST /api/applications
exports.addApplication = async (req, res) => {
  const { company, job, jobDetails, status } = req.body;
  if (!company || !job || !jobDetails) {
    return res.status(400).json({ message: "Company, job title and job description are required" });
  }
  if (status !== undefined && !STATUSES.includes(status)) {
    return res.status(400).json({ message: `Status must be one of: ${STATUSES.join(", ")}` });
  }

  try {
    const application = new Application({ user: req.userId });
    applyFields(application, req.body);
    application.appliedOn = application.appliedOn || new Date();
    application.status = status || "applied";
    application.statusHistory = [{ status: application.status, changedAt: application.appliedOn }];
    if (application.status === "applied" && req.body.followUpOn === undefined) {
      application.followUpOn = new Date(application.appliedOn.getTime() + FOLLOW_UP_AFTER_DAYS * DAY);
    }

    const extractionError = await extractAndStoreSkills(application);
    await application.save();

    res.status(201).json({
      application,
      warning: extractionError
        ? "Saved, but the AI could not read the job description yet. Readiness will retry it later."
        : undefined,
    });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// PUT /api/applications/:applicationId
exports.updateApplication = async (req, res) => {
  try {
    const application = await Application.findOne({
      _id: req.params.applicationId,
      user: req.userId,
    });
    if (!application) return res.status(404).json({ message: "Application not found" });

    const descriptionChanged =
      req.body.jobDetails !== undefined && req.body.jobDetails.trim() !== application.jobDetails;

    applyFields(application, req.body);
    if (req.body.status !== undefined) {
      if (!STATUSES.includes(req.body.status)) {
        return res.status(400).json({ message: "Invalid status" });
      }
      setStatus(application, req.body.status);
    }
    if (descriptionChanged) await extractAndStoreSkills(application);

    await application.save();
    res.json(application);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// PATCH /api/applications/:applicationId/status — { status }
exports.updateStatus = async (req, res) => {
  const { status } = req.body;
  if (!STATUSES.includes(status)) {
    return res.status(400).json({ message: `Status must be one of: ${STATUSES.join(", ")}` });
  }
  try {
    const application = await Application.findOne({
      _id: req.params.applicationId,
      user: req.userId,
    });
    if (!application) return res.status(404).json({ message: "Application not found" });

    setStatus(application, status);
    await application.save();
    res.json(application);
  } catch (err) {
    sendError(res, err);
  }
};

// DELETE /api/applications/:applicationId
exports.deleteApplication = async (req, res) => {
  try {
    const application = await Application.findOneAndDelete({
      _id: req.params.applicationId,
      user: req.userId,
    });
    if (!application) return res.status(404).json({ message: "Application not found" });
    res.json({ message: "Application deleted successfully" });
  } catch (err) {
    sendError(res, err);
  }
};

// ---------- Home page: stats and reminders ----------

// GET /api/applications/summary
exports.getSummary = async (req, res) => {
  try {
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * DAY);
    const nextWeek = new Date(now.getTime() + 7 * DAY);

    const [counts] = await Application.aggregate([
      { $match: { user: req.userId } },
      {
        $facet: {
          byStatus: [{ $group: { _id: "$status", count: { $sum: 1 } } }],
          thisWeek: [{ $match: { appliedOn: { $gte: weekAgo } } }, { $count: "n" }],
          // "Heard back" = the application moved past "applied" at any point,
          // including rejections that came after a reply
          responded: [
            { $match: { "statusHistory.status": { $in: ["online_test", "interview", "offer"] } } },
            { $count: "n" },
          ],
        },
      },
    ]);

    const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
    counts.byStatus.forEach(({ _id, count }) => {
      byStatus[_id || "applied"] = count;
    });
    const total = Object.values(byStatus).reduce((a, b) => a + b, 0);
    const responded = counts.responded[0]?.n || 0;

    const reminderDocs = await Application.find({
      user: req.userId,
      status: trusted({ $ne: "rejected" }),
      $or: [
        { status: "applied", followUpOn: trusted({ $lte: now }) },
        { "nextEvent.date": trusted({ $gte: now, $lte: nextWeek }) },
      ],
    }).sort({ "nextEvent.date": 1, followUpOn: 1 });

    const reminders = reminderDocs.map((a) => {
      const upcoming = a.nextEvent?.date && a.nextEvent.date >= now;
      return upcoming
        ? { type: "event", applicationId: a._id, company: a.company, label: a.nextEvent.label, date: a.nextEvent.date, status: a.status }
        : { type: "followUp", applicationId: a._id, company: a.company, appliedOn: a.appliedOn };
    });

    res.json({
      total,
      thisWeek: counts.thisWeek[0]?.n || 0,
      responseRate: total ? Math.round((responded / total) * 100) : 0,
      interviews: byStatus.interview,
      byStatus,
      reminders,
    });
  } catch (err) {
    sendError(res, err);
  }
};

// ---------- Skill extraction backlog ----------

// POST /api/applications/extract-skills — analyses up to 5 applications that
// have no extracted skills yet (e.g. added before this feature, or the AI failed)
exports.extractPendingSkills = async (req, res) => {
  try {
    const pending = await Application.find({
      user: req.userId,
      skillsExtractedAt: trusted({ $exists: false }),
    }).limit(5);

    let processed = 0;
    let lastError = null;
    for (const application of pending) {
      const error = await extractAndStoreSkills(application);
      if (error) {
        lastError = error;
        break; // the AI is failing; don't hammer it
      }
      await application.save();
      processed += 1;
    }

    const remaining = await Application.countDocuments({
      user: req.userId,
      skillsExtractedAt: trusted({ $exists: false }),
    });
    if (lastError && processed === 0) {
      return res.status(502).json({ message: lastError, remaining });
    }
    res.json({ processed, remaining });
  } catch (err) {
    sendError(res, err);
  }
};

// ---------- AI features for one application ----------

async function loadForAi(req) {
  const { applicationId } = req.body;
  if (!applicationId) {
    const err = new Error("applicationId is required");
    err.status = 400;
    throw err;
  }
  const [application, user] = await Promise.all([
    Application.findOne({ _id: applicationId, user: req.userId }),
    User.findById(req.userId, "skills targetRoles"),
  ]);
  if (!application) {
    const err = new Error("Application not found");
    err.status = 404;
    throw err;
  }
  // Older applications may not have extracted skills yet
  if (!application.skillsExtractedAt) {
    const error = await extractAndStoreSkills(application);
    if (error) {
      const err = new Error(error);
      err.status = 502;
      throw err;
    }
    await application.save();
  }
  return { application, user };
}

function compareSkills(requiredSkills, userSkills) {
  const mine = new Map(userSkills.map((s) => [skillKey(s.name), s]));
  const matchedSkills = [];
  const improveSkills = [];
  const missingSkills = [];

  requiredSkills.forEach((req) => {
    const have = mine.get(req.key);
    if (!have) return missingSkills.push(req.name);
    matchedSkills.push(req.name);
    if (req.strong && have.level !== "advanced") improveSkills.push(req.name);
  });

  return { matchedSkills, improveSkills, missingSkills };
}

// POST /api/applications/skillAnalysis — { applicationId }
exports.SkillAnaylysisForJob = async (req, res) => {
  try {
    const { application, user } = await loadForAi(req);
    res.json({
      message: "Skill gap analysis complete",
      job: application.job,
      company: application.company,
      ...compareSkills(application.requiredSkills, user.skills),
    });
  } catch (err) {
    sendError(res, err);
  }
};

// POST /api/applications/skillRecommendations — { applicationId }
exports.SkillsRecommedationsForJob = async (req, res) => {
  try {
    const { application, user } = await loadForAi(req);
    const { missingSkills } = compareSkills(application.requiredSkills, user.skills);
    const skillRecommendations = await ai.generateSkillRecommendations(
      application.jobDetails,
      missingSkills
    );
    res.json({ skillRecommendations });
  } catch (err) {
    sendError(res, err);
  }
};

// POST /api/applications/interviewPrep — { applicationId }
exports.interviewPrepForJob = async (req, res) => {
  try {
    const { applicationId } = req.body;
    const application = await Application.findOne({ _id: applicationId, user: req.userId });
    if (!application) return res.status(404).json({ message: "Application not found" });

    const recommendations = await ai.generateInterviewPrep(application.jobDetails);
    res.json({ recommendations });
  } catch (err) {
    sendError(res, err);
  }
};
