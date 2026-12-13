const mongoose = require("mongoose");
const Application = require("../models/Application");
const Roadmap = require("../models/Roadmap");
const User = require("../models/User");
const { skillKey } = require("../utils/skills");

const sendError = (res, err) =>
  res.status(err.status || 500).json({ message: err.message });

// Share of required skills (counted across applications) that the user already has
function readinessFor(applications, userKeys) {
  let required = 0;
  let matched = 0;
  applications.forEach((a) => {
    a.requiredSkills.forEach((s) => {
      required += 1;
      if (userKeys.has(s.key)) matched += 1;
    });
  });
  return {
    percent: required ? Math.round((matched / required) * 100) : null,
    jobs: applications.length,
  };
}

// GET /api/readiness
exports.getReadiness = async (req, res) => {
  try {
    const user = await User.findById(req.userId, "skills targetRoles");
    const userKeys = new Set(user.skills.map((s) => skillKey(s.name)));

    const active = await Application.find(
      // trusted(): an operator written here, not user input (sanitizeFilter is on)
      { user: req.userId, status: mongoose.trusted({ $ne: "rejected" }) },
      "role requiredSkills skillsExtractedAt"
    );

    const analysed = active.filter((a) => a.skillsExtractedAt);
    const pending = active.length - analysed.length;

    // Readiness per target role, plus an overall figure
    const roles = user.targetRoles.map((role) => ({
      role,
      ...readinessFor(
        analysed.filter((a) => (a.role || "").toLowerCase() === role.toLowerCase()),
        userKeys
      ),
    }));
    const overall = readinessFor(analysed, userKeys);

    // Skills the saved jobs ask for that the user doesn't have, most common first
    const missing = await Application.aggregate([
      {
        $match: {
          user: user._id,
          status: { $ne: "rejected" },
          skillsExtractedAt: { $exists: true },
        },
      },
      { $unwind: "$requiredSkills" },
      { $match: { "requiredSkills.key": { $nin: [...userKeys] } } },
      {
        $group: {
          _id: "$requiredSkills.key",
          name: { $first: "$requiredSkills.name" },
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1, name: 1 } },
      { $limit: 5 },
    ]);

    const roadmaps = await Roadmap.find({ user: req.userId }).sort({ createdAt: -1 });
    const withRoadmap = new Set(roadmaps.map((r) => r.skillKey));

    res.json({
      roles,
      overall,
      jobsAnalysed: analysed.length,
      pending,
      topMissing: missing.map((m) => ({
        skill: m.name,
        key: m._id,
        count: m.count,
        hasRoadmap: withRoadmap.has(m._id),
      })),
      roadmaps,
    });
  } catch (err) {
    sendError(res, err);
  }
};
