const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

const {
  improveResumeContent,
} = require("../controllers/aiController");

router.post(
  "/improve",
  authMiddleware,
  improveResumeContent
);

module.exports = router;