const express = require("express");
const multer = require("multer");
const auth = require("../middleware/auth");
const { getProfile, updateProfile, uploadResume } = require("../controllers/profileController");

const router = express.Router();

// Resumes are parsed in memory and never written to disk
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === "application/pdf" || /\.pdf$/i.test(file.originalname)) cb(null, true);
    else cb(Object.assign(new Error("Only PDF resumes are supported"), { status: 400 }));
  },
});

// Turns multer errors (too large, wrong type) into 400 responses
const resumeUpload = (req, res, next) =>
  upload.single("resume")(req, res, (err) => {
    if (!err) return next();
    const message =
      err.code === "LIMIT_FILE_SIZE" ? "Resume must be smaller than 5 MB" : err.message;
    res.status(err.status || 400).json({ message });
  });

router.use(auth);
router.get("/", getProfile);
router.put("/", updateProfile);
router.post("/resume", resumeUpload, uploadResume);

module.exports = router;
