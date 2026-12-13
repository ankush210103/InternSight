// One-time data migrations, safe to run on every startup (each step is idempotent).
const mongoose = require("mongoose");
const Application = require("../models/Application");
const Skills = require("../models/Skills");
const User = require("../models/User");
const { skillKey, levelFromProficiency } = require("../utils/skills");

async function migrateApplications() {
  // Applications created before the status pipeline existed
  const result = await Application.updateMany({ status: mongoose.trusted({ $exists: false }) }, [
    {
      $set: {
        status: "applied",
        appliedOn: { $ifNull: ["$appliedOn", "$createdAt"] },
        statusHistory: [{ status: "applied", changedAt: { $ifNull: ["$appliedOn", "$createdAt"] } }],
      },
    },
  ]);
  if (result.modifiedCount) {
    console.log(`Migrated ${result.modifiedCount} application(s) to the status pipeline`);
  }
}

async function migrateLegacySkills() {
  // Skills used to live in a separate "skills" collection with 0/1/2 proficiency
  const legacyDocs = await Skills.find({});
  for (const doc of legacyDocs) {
    const user = await User.findById(doc.user);
    if (user) {
      const existing = new Set(user.skills.map((s) => skillKey(s.name)));
      doc.skills.forEach((s) => {
        if (!existing.has(skillKey(s.skill))) {
          user.skills.push({
            name: s.skill,
            level: levelFromProficiency(s.proficiency),
            source: "manual",
            addedAt: s.dateGained || Date.now(),
          });
          existing.add(skillKey(s.skill));
        }
      });
      await user.save();
    }
    await Skills.deleteOne({ _id: doc._id });
  }
  if (legacyDocs.length) {
    console.log(`Migrated legacy skills for ${legacyDocs.length} user(s)`);
  }
}

async function runMigrations() {
  try {
    await migrateApplications();
    await migrateLegacySkills();
  } catch (err) {
    // Never block startup on a migration problem; log it so it can be fixed
    console.error("Migration error:", err.message);
  }
}

module.exports = runMigrations;
