const User = require("../models/User");
const { LEVELS, skillKey, levelFromProficiency } = require("../utils/skills");

// Accepts { name, level } and, for older clients, { skill, proficiency }
const readSkill = (body) => ({
  name: typeof (body.name ?? body.skill) === "string" ? (body.name ?? body.skill).trim() : "",
  level:
    body.level !== undefined
      ? body.level
      : body.proficiency !== undefined
      ? levelFromProficiency(body.proficiency)
      : undefined,
});

const findSkill = (user, name) =>
  user.skills.find((s) => skillKey(s.name) === skillKey(name));

// GET /api/skills
exports.getSkillsByUser = async (req, res) => {
  try {
    const user = await User.findById(req.userId, "skills");
    res.json(user.skills);
  } catch (err) {
    res.status(500).json({ message: "Error fetching skills", error: err.message });
  }
};

// POST /api/skills — { name, level }
exports.addSkill = async (req, res) => {
  const { name, level = "beginner" } = readSkill(req.body);
  if (!name) return res.status(400).json({ message: "Skill name is required" });
  if (!LEVELS.includes(level)) {
    return res.status(400).json({ message: `Level must be one of: ${LEVELS.join(", ")}` });
  }

  try {
    const user = await User.findById(req.userId);
    if (findSkill(user, name)) {
      return res
        .status(409)
        .json({ message: `You already have "${name}". Update it instead.` });
    }
    user.skills.push({ name: name.slice(0, 60), level, source: "manual" });
    await user.save();
    res.status(201).json(user.skills);
  } catch (err) {
    res.status(500).json({ message: "Error adding skill", error: err.message });
  }
};

// PUT /api/skills — { name, level }
exports.updateSkill = async (req, res) => {
  const { name, level } = readSkill(req.body);
  if (!name || !LEVELS.includes(level)) {
    return res.status(400).json({ message: "Skill name and a valid level are required" });
  }

  try {
    const user = await User.findById(req.userId);
    const skill = findSkill(user, name);
    if (!skill) return res.status(404).json({ message: "Skill not found." });

    skill.level = level;
    skill.source = "manual"; // a hand-set level should survive future resume uploads
    await user.save();
    res.json(user.skills);
  } catch (err) {
    res.status(500).json({ message: "Error updating skill", error: err.message });
  }
};

// DELETE /api/skills — { name }
exports.deleteSkill = async (req, res) => {
  const { name } = readSkill(req.body);
  if (!name) return res.status(400).json({ message: "Skill name is required" });

  try {
    const user = await User.findById(req.userId);
    const before = user.skills.length;
    user.skills = user.skills.filter((s) => skillKey(s.name) !== skillKey(name));
    if (user.skills.length === before) {
      return res.status(404).json({ message: "Skill not found." });
    }
    await user.save();
    res.json(user.skills);
  } catch (err) {
    res.status(500).json({ message: "Error deleting skill", error: err.message });
  }
};
