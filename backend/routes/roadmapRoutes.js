const express = require("express");
const auth = require("../middleware/auth");
const {
  getRoadmaps,
  createRoadmap,
  updateStep,
  deleteRoadmap,
} = require("../controllers/roadmapController");

const router = express.Router();
router.use(auth);
router.get("/", getRoadmaps);
router.post("/", createRoadmap);
router.patch("/:roadmapId/steps/:stepId", updateStep);
router.delete("/:roadmapId", deleteRoadmap);

module.exports = router;
