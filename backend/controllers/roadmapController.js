const Roadmap = require("../models/Roadmap");
const User = require("../models/User");
const { generateRoadmapSteps } = require("../services/ai");
const { skillKey } = require("../utils/skills");

const DAY = 24 * 60 * 60 * 1000;

const sendError = (res, err) =>
  res.status(err.status || 500).json({ message: err.message });

// GET /api/roadmaps
exports.getRoadmaps = async (req, res) => {
  try {
    const roadmaps = await Roadmap.find({ user: req.userId }).sort({ createdAt: -1 });
    res.json(roadmaps);
  } catch (err) {
    sendError(res, err);
  }
};

// POST /api/roadmaps — { skill }. Returns the existing roadmap if there is one.
exports.createRoadmap = async (req, res) => {
  const skill = typeof req.body.skill === "string" ? req.body.skill.trim().slice(0, 60) : "";
  if (!skill) return res.status(400).json({ message: "Skill is required" });

  try {
    const key = skillKey(skill);
    const existing = await Roadmap.findOne({ user: req.userId, skillKey: key });
    if (existing) return res.json(existing);

    const user = await User.findById(req.userId, "targetRoles");
    const steps = await generateRoadmapSteps(skill, user.targetRoles[0]);
    if (steps.length === 0) {
      return res.status(502).json({ message: "The AI did not return a roadmap. Try again." });
    }

    const now = Date.now();
    const roadmap = await Roadmap.create({
      user: req.userId,
      skill,
      skillKey: key,
      steps: steps.map((s) => ({ title: s.title, dueDate: new Date(now + s.days * DAY) })),
    });
    res.status(201).json(roadmap);
  } catch (err) {
    if (err.code === 11000) {
      // Created by a parallel request in the meantime
      const roadmap = await Roadmap.findOne({ user: req.userId, skillKey: skillKey(skill) });
      return res.json(roadmap);
    }
    sendError(res, err);
  }
};

// PATCH /api/roadmaps/:roadmapId/steps/:stepId — { done }
exports.updateStep = async (req, res) => {
  try {
    const roadmap = await Roadmap.findOne({ _id: req.params.roadmapId, user: req.userId });
    if (!roadmap) return res.status(404).json({ message: "Roadmap not found" });

    const step = roadmap.steps.id(req.params.stepId);
    if (!step) return res.status(404).json({ message: "Step not found" });

    step.done = Boolean(req.body.done);
    await roadmap.save();
    res.json(roadmap);
  } catch (err) {
    sendError(res, err);
  }
};

// DELETE /api/roadmaps/:roadmapId
exports.deleteRoadmap = async (req, res) => {
  try {
    const roadmap = await Roadmap.findOneAndDelete({ _id: req.params.roadmapId, user: req.userId });
    if (!roadmap) return res.status(404).json({ message: "Roadmap not found" });
    res.json({ message: "Roadmap deleted" });
  } catch (err) {
    sendError(res, err);
  }
};
