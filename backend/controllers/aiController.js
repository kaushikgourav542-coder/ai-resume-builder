const { GoogleGenerativeAI } = require("@google/generative-ai");

const improveResumeContent = async (req, res) => {
  try {
    const { text, type } = req.body;

    if (!text || !text.trim()) {
      return res.status(400).json({
        message: "Please provide content to improve.",
      });
    }

    const allowedTypes = [
      "summary",
      "experience",
      "project",
      "coverLetter",
    ];

    if (!allowedTypes.includes(type)) {
      return res.status(400).json({
        message: "Invalid content type.",
      });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        message: "Gemini API key is not configured.",
      });
    }

    const genAI = new GoogleGenerativeAI(
      process.env.GEMINI_API_KEY
    );

    const model = genAI.getGenerativeModel({
      model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
    });

    let prompt = "";

    if (type === "coverLetter") {
      prompt = `
You are an expert professional cover letter writer.

Create a professional, personalized job application cover letter
using the candidate's resume details and the provided job description.

IMPORTANT RULES:
- Write a complete professional cover letter.
- Use a professional but natural tone.
- Connect the candidate's actual skills and projects to the job requirements.
- Highlight relevant technical skills.
- Keep the letter concise, approximately 250-350 words.
- Do not invent work experience, qualifications, skills, achievements,
  company names, or certifications.
- Do not claim the candidate has experience that is not mentioned.
- If information is missing, do not make it up.
- Avoid generic and repetitive statements.
- Return only the cover letter.
- Do not include explanations or markdown formatting.

Candidate Resume and Job Description:

${text}
`;
    } else {
      prompt = `
You are a professional resume writing assistant.

Improve the following ${type} content for a professional job resume.

Rules:
- Correct grammar and sentence structure.
- Use professional and clear language.
- Make the content concise and impactful.
- Do not invent experience, skills, achievements, or numbers.
- Preserve the original meaning.
- Return only the improved content.

Original content:
${text}
`;
    }

    const result = await model.generateContent(prompt);

    const improvedText = result.response.text().trim();

    return res.status(200).json({
      improvedText,
    });

  } catch (error) {
    console.error("AI Resume Improvement Error:", error);

    return res.status(500).json({
      message: "Unable to improve resume content right now.",
    });
  }
};

module.exports = {
  improveResumeContent,
};