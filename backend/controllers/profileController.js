const { PDFParse } = require("pdf-parse");
const User = require("../models/User");
const { extractResumeSkills } = require("../services/ai");
const { skillKey, profileStrength } = require("../utils/skills");

const sendError = (res, err) =>
  res.status(err.status || 500).json({ message: err.message });

// The profile as the frontend sees it (no password), plus its strength score
const toProfile = (user) => {
  const u = user.toObject();
  delete u.password;
  delete u.__v;
  return { ...u, strength: profileStrength(u) };
};

const cleanString = (v, max = 200) =>
  typeof v === "string" ? v.trim().slice(0, max) : undefined;

const cleanUrl = (v) => {
  const s = cleanString(v, 300);
  if (!s) return "";
  return /^https?:\/\//i.test(s) ? s : `https://${s}`;
};

// GET /api/profile
exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    res.json(toProfile(user));
  } catch (err) {
    sendError(res, err);
  }
};

// PUT /api/profile — any subset of the editable fields
exports.updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    const b = req.body;

    if (b.name !== undefined) {
      const name = cleanString(b.name, 100);
      if (!name) return res.status(400).json({ message: "Name cannot be empty" });
      user.name = name;
    }
    ["college", "degree", "location"].forEach((f) => {
      if (b[f] !== undefined) user[f] = cleanString(b[f]) || undefined;
    });
    if (b.gradYear !== undefined) {
      const year = Number(b.gradYear);
      user.gradYear = Number.isInteger(year) && year > 1950 && year < 2100 ? year : undefined;
    }
    if (b.targetRoles !== undefined) {
      if (!Array.isArray(b.targetRoles)) {
        return res.status(400).json({ message: "targetRoles must be a list" });
      }
      const seen = new Set();
      user.targetRoles = b.targetRoles
        .map((r) => cleanString(r, 60))
        .filter((r) => r && !seen.has(r.toLowerCase()) && seen.add(r.toLowerCase()))
        .slice(0, 5);
    }
    if (b.links !== undefined && typeof b.links === "object") {
      ["github", "linkedin", "leetcode", "portfolio"].forEach((k) => {
        if (b.links[k] !== undefined) user.links[k] = cleanUrl(b.links[k]) || undefined;
      });
    }
    if (b.projects !== undefined) {
      if (!Array.isArray(b.projects)) {
        return res.status(400).json({ message: "projects must be a list" });
      }
      user.projects = b.projects
        .filter((p) => p && cleanString(p.title))
        .slice(0, 20)
        .map((p) => ({
          title: cleanString(p.title, 120),
          link: p.link ? cleanUrl(p.link) : undefined,
          techStack: (Array.isArray(p.techStack) ? p.techStack : String(p.techStack || "").split(","))
            .map((t) => cleanString(t, 40))
            .filter(Boolean)
            .slice(0, 15),
        }));
    }

    await user.save();
    res.json(toProfile(user));
  } catch (err) {
    sendError(res, err);
  }
};

// POST /api/profile/resume — multipart form with a "resume" PDF file
exports.uploadResume = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "Choose a PDF file to upload" });
  }

  let text;
  const parser = new PDFParse({ data: req.file.buffer });
  try {
    text = (await parser.getText()).text || "";
  } catch (err) {
    return res.status(400).json({ message: "Could not read that PDF. Is it a valid, unlocked file?" });
  } finally {
    await parser.destroy().catch(() => {});
  }

  if (text.trim().length < 50) {
    return res.status(400).json({
      message: "No text found in that PDF. Scanned/image-only resumes are not supported.",
    });
  }

  try {
    const found = await extractResumeSkills(text);
    const user = await User.findById(req.userId);

    // Add new skills; refresh levels of skills that came from an earlier resume,
    // but never overwrite a skill the student entered by hand.
    const byKey = new Map(user.skills.map((s) => [skillKey(s.name), s]));
    let added = 0;
    found.forEach(({ name, level }) => {
      const existing = byKey.get(skillKey(name));
      if (!existing) {
        user.skills.push({ name, level, source: "resume" });
        byKey.set(skillKey(name), user.skills[user.skills.length - 1]);
        added += 1;
      } else if (existing.source === "resume") {
        existing.level = level;
      }
    });

    user.resumeFileName = req.file.originalname;
    user.resumeUploadedAt = new Date();
    await user.save();

    res.json({ added, found: found.length, profile: toProfile(user) });
  } catch (err) {
    sendError(res, err);
  }
};

exports.toProfile = toProfile;
