const mongoose = require("mongoose");

const roadmapSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    skill: { type: String, required: true, trim: true },
    skillKey: { type: String, required: true }, // normalized, for uniqueness/matching
    steps: [
      {
        title: { type: String, required: true },
        dueDate: Date,
        done: { type: Boolean, default: false },
      },
    ],
  },
  { timestamps: true }
);

roadmapSchema.index({ user: 1, skillKey: 1 }, { unique: true });

module.exports = mongoose.model("Roadmap", roadmapSchema);
