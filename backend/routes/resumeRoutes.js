const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");

const {
  createResume,
  getResumes,
  getResumeById,
  updateResume,
  deleteResume,
  getResumeVersions,
  restoreResumeVersion,
  getPublicResume,
  updateResumeSharing,
  getResumeShareLink,
} = require("../controllers/resumeController");

// Public route - login required nahi hai
router.get("/public/:shareToken", getPublicResume);

// Protected routes
router.use(protect);

// Create Resume
router.post("/", createResume);

// Get All Resumes
router.get("/", getResumes);

// Resume Version History
router.get("/:id/versions", getResumeVersions);

// Restore Previous Version
router.post("/:id/versions/:versionId/restore", restoreResumeVersion);

// Enable / Disable Sharing
router.patch("/:id/sharing", updateResumeSharing);

// Get Sharing Status
router.get("/:id/sharing", getResumeShareLink);

// Get Single Resume
router.get("/:id", getResumeById);

// Update Resume
router.put("/:id", updateResume);

// Delete Resume
router.delete("/:id", deleteResume);

module.exports = router;