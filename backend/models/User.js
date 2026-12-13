const mongoose = require("mongoose");
const { LEVELS } = require("../utils/skills");

const skillSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    level: { type: String, enum: LEVELS, default: "beginner" },
    source: { type: String, enum: ["manual", "resume"], default: "manual" },
    addedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const projectSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  techStack: [{ type: String, trim: true }],
  link: { type: String, trim: true },
});

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true }, // bcrypt hash

    // Career profile
    college: { type: String, trim: true },
    degree: { type: String, trim: true }, // e.g. "B.Tech CSE"
    gradYear: Number,
    location: { type: String, trim: true },
    targetRoles: [{ type: String, trim: true }], // ["SDE-1", "Backend developer"]
    links: {
      github: { type: String, trim: true },
      linkedin: { type: String, trim: true },
      leetcode: { type: String, trim: true },
      portfolio: { type: String, trim: true },
    },
    resumeFileName: String,
    resumeUploadedAt: Date,
    skills: [skillSchema],
    projects: [projectSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
