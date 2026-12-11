const Resume = require("../models/resume");
const crypto = require("crypto");

const allowedFields = [
  "title",
  "personalInfo",
  "summary",
  "experience",
  "education",
  "skills",
  "projects",
  "template",
];

const versionFields = [
  "title",
  "personalInfo",
  "summary",
  "experience",
  "education",
  "skills",
  "projects",
  "template",
];

// Save current resume as a version
const saveResumeVersion = (resume) => {
  const snapshot = {};

  versionFields.forEach((field) => {
    snapshot[field] = resume[field]?.toObject
      ? resume[field].toObject()
      : JSON.parse(JSON.stringify(resume[field] ?? null));
  });

  resume.versions.push(snapshot);

  // Keep only the latest 20 versions
  if (resume.versions.length > 20) {
    resume.versions = resume.versions.slice(-20);
  }
};

// Create Resume
exports.createResume = async (req, res) => {
  try {
    const resumeData = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        resumeData[field] = req.body[field];
      }
    });

    const resume = await Resume.create({
      ...resumeData,
      user: req.user.id,
    });

    res.status(201).json({
      message: "Resume created successfully",
      resume,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Get All Resumes
exports.getResumes = async (req, res) => {
  try {
    const resumes = await Resume.find({
      user: req.user.id,
    }).sort({ updatedAt: -1 });

    res.json(resumes);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Get Single Resume
exports.getResumeById = async (req, res) => {
  try {
    const resume = await Resume.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!resume) {
      return res.status(404).json({
        message: "Resume not found",
      });
    }

    res.json(resume);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Update Resume and Save Previous Version
exports.updateResume = async (req, res) => {
  try {
    const resume = await Resume.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!resume) {
      return res.status(404).json({
        message: "Resume not found",
      });
    }

    saveResumeVersion(resume);

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        resume[field] = req.body[field];
      }
    });

    await resume.save();

    res.json({
      message: "Resume updated successfully",
      resume,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Get Resume Version History
exports.getResumeVersions = async (req, res) => {
  try {
    const resume = await Resume.findOne({
      _id: req.params.id,
      user: req.user.id,
    }).select("versions");

    if (!resume) {
      return res.status(404).json({
        message: "Resume not found",
      });
    }

    res.json(resume.versions);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Restore Previous Resume Version
exports.restoreResumeVersion = async (req, res) => {
  try {
    const resume = await Resume.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!resume) {
      return res.status(404).json({
        message: "Resume not found",
      });
    }

    const version = resume.versions.id(req.params.versionId);

    if (!version) {
      return res.status(404).json({
        message: "Resume version not found",
      });
    }

    // Save current resume before restoring
    saveResumeVersion(resume);

    versionFields.forEach((field) => {
      resume[field] = version[field];
    });

    await resume.save();

    res.json({
      message: "Resume version restored successfully",
      resume,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Delete Resume
exports.deleteResume = async (req, res) => {
  try {
    const resume = await Resume.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!resume) {
      return res.status(404).json({
        message: "Resume not found",
      });
    }

    res.json({
      message: "Resume deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};
// Get Public Resume
exports.getPublicResume = async (req, res) => {
  try {
    const resume = await Resume.findOne({
      shareToken: req.params.shareToken,
      isPublic: true,
    }).select(
      "title personalInfo summary experience education skills projects template"
    );

    if (!resume) {
      return res.status(404).json({
        message: "Public resume not found or sharing is disabled",
      });
    }

    res.json({ resume });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};


// Enable / Disable Resume Sharing
exports.updateResumeSharing = async (req, res) => {
  try {
    const resume = await Resume.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!resume) {
      return res.status(404).json({
        message: "Resume not found",
      });
    }

    const { isPublic } = req.body;

    if (typeof isPublic !== "boolean") {
      return res.status(400).json({
        message: "Please provide isPublic as true or false",
      });
    }

    if (isPublic) {
      // Generate a new token whenever sharing is enabled
      resume.shareToken = crypto.randomBytes(32).toString("hex");
      resume.isPublic = true;
    } else {
      // Disable sharing and invalidate old link
      resume.isPublic = false;
      resume.shareToken = null;
    }

    await resume.save();

    res.json({
      message: isPublic
        ? "Resume sharing enabled"
        : "Resume sharing disabled",
      isPublic: resume.isPublic,
      shareToken: resume.shareToken,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};


// Get Resume Sharing Status
exports.getResumeShareLink = async (req, res) => {
  try {
    const resume = await Resume.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!resume) {
      return res.status(404).json({
        message: "Resume not found",
      });
    }

    res.json({
      isPublic: resume.isPublic,
      shareToken: resume.shareToken,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};