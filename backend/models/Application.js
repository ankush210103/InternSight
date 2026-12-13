const mongoose = require("mongoose");

const STATUSES = ["applied", "online_test", "interview", "offer", "rejected"];

const requiredSkillSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    key: { type: String, required: true }, // normalized name used for matching
    strong: { type: Boolean, default: false }, // job asks for strong proficiency
  },
  { _id: false }
);

const applicationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    company: { type: String, required: true, trim: true },
    job: { type: String, required: true, trim: true }, // job title
    role: { type: String, trim: true }, // one of the user's target roles
    jobDetails: { type: String, required: true }, // the job description
    deadline: Date,
    contactInfo: String,
    appliedOn: { type: Date, default: Date.now },

    status: { type: String, enum: STATUSES, default: "applied", index: true },
    statusHistory: [
      {
        _id: false,
        status: { type: String, enum: STATUSES },
        changedAt: { type: Date, default: Date.now },
      },
    ],

    // Extracted by the LLM once, when the application is saved
    requiredSkills: [requiredSkillSchema],
    skillsExtractedAt: Date,

    nextEvent: {
      label: { type: String, trim: true }, // e.g. "Round 1", "Online test"
      date: Date,
    },
    followUpOn: Date, // drives the reminder banner
    notes: String,
  },
  { timestamps: true }
);

applicationSchema.statics.STATUSES = STATUSES;

module.exports = mongoose.model("Application", applicationSchema);
