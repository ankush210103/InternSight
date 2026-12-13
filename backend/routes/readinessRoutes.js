const express = require("express");
const auth = require("../middleware/auth");
const { getReadiness } = require("../controllers/readinessController");

const router = express.Router();
router.use(auth);
router.get("/", getReadiness);

module.exports = router;
