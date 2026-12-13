const express = require("express");
const {
  getApplications,
  getSummary,
  addApplication,
  updateApplication,
  updateStatus,
  deleteApplication,
  extractPendingSkills,
  SkillAnaylysisForJob,
  SkillsRecommedationsForJob,
  interviewPrepForJob,
} = require("../controllers/applicationController");
const auth = require("../middleware/auth");

const router = express.Router();

// Every application route requires a logged-in user
router.use(auth);

router.get("/", getApplications);
router.get("/summary", getSummary);
router.post("/", addApplication);
router.post("/extract-skills", extractPendingSkills);
router.post("/skillAnalysis", SkillAnaylysisForJob);
router.post("/skillRecommendations", SkillsRecommedationsForJob);
router.post("/interviewPrep", interviewPrepForJob);
router.put("/:applicationId", updateApplication);
router.patch("/:applicationId/status", updateStatus);
router.delete("/:applicationId", deleteApplication);

module.exports = router;
