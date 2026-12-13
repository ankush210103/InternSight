const express = require("express");
const {
  addSkill,
  updateSkill,
  deleteSkill,
  getSkillsByUser,
} = require("../controllers/skillController");
const auth = require("../middleware/auth");

const router = express.Router();

// Every skill route requires a logged-in user
router.use(auth);

// Get all skills of the logged-in user
router.get("/", getSkillsByUser);

// Add a new skill
router.post("/", addSkill);

// Update an existing skill (identified by name in the body)
router.put("/", updateSkill);

// Delete a skill (identified by name in the body)
router.delete("/", deleteSkill);

module.exports = router;
