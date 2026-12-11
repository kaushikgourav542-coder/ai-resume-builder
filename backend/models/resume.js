const mongoose = require("mongoose");

const resumeVersionSchema = new mongoose.Schema(
  {
    title: String,
    personalInfo: {
      fullName: String,
      email: String,
      phone: String,
      address: String,
      linkedin: String,
      github: String,
    },
    summary: String,
    experience: [
      {
        company: String,
        position: String,
        startDate: String,
        endDate: String,
        duration: String,
        description: String,
      },
    ],
    education: [
      {
        institution: String,
        degree: String,
        year: String,
      },
    ],
    skills: [String],
    projects: [
      {
        name: String,
        description: String,
        technologies: [String],
        link: String,
      },
    ],
    template: String,
    savedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const resumeSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    title: {
      type: String,
      default: "My Resume",
    },

    personalInfo: {
      fullName: String,
      email: String,
      phone: String,
      address: String,
      linkedin: String,
      github: String,
    },

    summary: {
      type: String,
      default: "",
    },

    experience: [
      {
        company: { type: String, default: "" },
        position: { type: String, default: "" },
        startDate: { type: String, default: "" },
        endDate: { type: String, default: "" },
        duration: { type: String, default: "" },
        description: { type: String, default: "" },
      },
    ],

    education: [
      {
        institution: { type: String, default: "" },
        degree: { type: String, default: "" },
        year: { type: String, default: "" },
      },
    ],

    skills: {
      type: [String],
      default: [],
    },

    projects: [
      {
        name: { type: String, default: "" },
        description: { type: String, default: "" },
        technologies: { type: [String], default: [] },
        link: { type: String, default: "" },
      },
    ],

    isPublic: {
  type: Boolean,
  default: false,
},

shareToken: {
  type: String,
  default: null,
  unique: true,
  sparse: true,
},

    template: {
      type: String,
      enum: ["modern", "professional", "minimal", "ats-friendly"],
      default: "ats-friendly",
    },

    versions: {
      type: [resumeVersionSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Resume", resumeSchema);