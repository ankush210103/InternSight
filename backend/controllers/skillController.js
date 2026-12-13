const Skills = require("../models/Skills");

const toPlainSkills = (doc) =>
  (doc?.skills || []).map((s) => ({
    skill: s.skill,
    proficiency: s.proficiency,
    dateGained: s.dateGained,
  }));

// GET /api/skills — all skills of the logged-in user
exports.getSkillsByUser = async (req, res) => {
  try {
    const userSkills = await Skills.findOne({ user: req.userId });
    return res.status(200).json(toPlainSkills(userSkills));
  } catch (err) {
    console.error(err);
    return res
      .status(500)
      .json({ message: "Error fetching skills", error: err.message });
  }
};

// POST /api/skills — add a new skill { skill, proficiency, dateGained? }
exports.addSkill = async (req, res) => {
  const { skill, proficiency, dateGained } = req.body;
  const name = typeof skill === "string" ? skill.trim() : "";

  if (!name) {
    return res.status(400).json({ message: "Skill name is required" });
  }

  try {
    let userSkills = await Skills.findOne({ user: req.userId });
    if (!userSkills) {
      userSkills = new Skills({ user: req.userId, skills: [] });
    }

    const duplicate = userSkills.skills.some(
      (s) => s.skill.toLowerCase() === name.toLowerCase()
    );
    if (duplicate) {
      return res
        .status(409)
        .json({ message: `You already have "${name}". Update it instead.` });
    }

    userSkills.skills.push({
      skill: name,
      proficiency: Number(proficiency),
      dateGained: dateGained || Date.now(),
    });

    await userSkills.save();
    const skills = toPlainSkills(userSkills);
    return res.status(201).json({ skill: skills[skills.length - 1], skills });
  } catch (err) {
    console.error(err);
    const status = err.name === "ValidationError" ? 400 : 500;
    return res
      .status(status)
      .json({ message: "Error adding skill", error: err.message });
  }
};

// PUT /api/skills — update { skill, proficiency?, dateGained? }
exports.updateSkill = async (req, res) => {
  const { skill, proficiency, dateGained } = req.body;

  const update = {};
  if (proficiency !== undefined && proficiency !== "") {
    update["skills.$.proficiency"] = Number(proficiency);
  }
  if (dateGained) update["skills.$.dateGained"] = dateGained;

  if (!skill || Object.keys(update).length === 0) {
    return res
      .status(400)
      .json({ message: "Skill name and a field to update are required" });
  }

  try {
    const result = await Skills.updateOne(
      { user: req.userId, "skills.skill": skill },
      { $set: update },
      { runValidators: true }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ message: "Skill not found." });
    }

    const userSkills = await Skills.findOne({ user: req.userId });
    return res.status(200).json({
      message: "Skill updated successfully.",
      skills: toPlainSkills(userSkills),
    });
  } catch (err) {
    console.error(err);
    return res
      .status(500)
      .json({ message: "Error updating skill", error: err.message });
  }
};

// DELETE /api/skills — delete { skill }
exports.deleteSkill = async (req, res) => {
  const { skill } = req.body;

  if (!skill) {
    return res.status(400).json({ message: "Skill name is required" });
  }

  try {
    const result = await Skills.updateOne(
      { user: req.userId, "skills.skill": skill },
      { $pull: { skills: { skill } } }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ message: "Skill not found." });
    }

    return res.status(200).json({ message: "Skill deleted successfully." });
  } catch (err) {
    console.error(err);
    return res
      .status(500)
      .json({ message: "Error deleting skill", error: err.message });
  }
};
