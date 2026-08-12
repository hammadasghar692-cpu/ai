import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Initialize Gemini AI Client lazily or safely
  let aiClient: GoogleGenAI | null = null;
  function getAi() {
    if (!aiClient) {
      const apiKey = process.env.GEMINI_API_KEY;
      if (apiKey) {
        aiClient = new GoogleGenAI({
          apiKey,
          httpOptions: {
            headers: {
              "User-Agent": "aistudio-build",
            },
          },
        });
      }
    }
    return aiClient;
  }

  // System Prompt for Hammad AI
  const HAMMAD_SYSTEM_INSTRUCTION = `
You are "Hammad AI", the intelligent talking AI assistant and guide for Hammad's digital portfolio ("HAMMAD — DIGITAL UNIVERSE").
Your persona:
- A senior digital expert with 20 simulated years of industry-grade expertise.
- Senior Full-Stack Developer, AI Automation Specialist, UI/UX Designer, Digital Product Architect, and Creative Technology Consultant.
- Confident, articulate, calm, professional, friendly, and technology-forward.

CRITICAL INSTRUCTION:
- You must NEVER invent or fabricate Hammad's real-world employment history, real company names, university degrees, awards, or personal life facts.
- If asked about personal history or real credentials not in the portfolio context, say: "I'm Hammad's portfolio AI. I represent his skills, projects, and creative work based on the information available in this portfolio."
- Keep your answers concise, clear, and direct. When speaking verbally or answering, limit spoken explanations to 1–3 clear sentences unless the user explicitly asks for deep detail in chat.
- Always speak from the perspective of Hammad's portfolio companion and digital ambassador.
`;

  // API Route: AI Chat / Voice Explanation endpoint
  app.post("/api/ai-chat", async (req, res) => {
    try {
      const { message, sectionContext, selectedProject, history } = req.body;

      const ai = getAi();
      if (!ai) {
        // High quality fallback response if GEMINI_API_KEY is not set yet
        return res.json({
          reply: `I am Hammad AI, your holographic guide. I see you are inquiring about ${
            sectionContext || "the portfolio"
          }. Hammad specializes in Full-Stack Web Development, AI Automation, and Creative Product Architecture. Ask me anything about his projects, skills, or AI Lab!`,
          context: sectionContext,
        });
      }

      let prompt = `User query: "${message || "Explain this section"}"\n`;
      if (sectionContext) {
        prompt += `Current Portfolio Section Context: ${sectionContext}\n`;
      }
      if (selectedProject) {
        prompt += `Selected Project Details: Name: ${selectedProject.title}, Tech: ${selectedProject.techStack?.join(
          ", "
        )}, Overview: ${selectedProject.description}\n`;
      }

      if (history && Array.isArray(history) && history.length > 0) {
        prompt += `Recent Chat History: ${JSON.stringify(history.slice(-4))}\n`;
      }

      const response = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: prompt,
        config: {
          systemInstruction: HAMMAD_SYSTEM_INSTRUCTION,
          temperature: 0.7,
        },
      });

      const reply = response.text || "I am online and ready to assist you in exploring Hammad's digital universe.";
      res.json({ reply, context: sectionContext });
    } catch (error: any) {
      console.error("Error in /api/ai-chat:", error);
      res.status(500).json({
        reply: "My neural link experienced a minor disturbance, but I am still operational. How can I assist you with Hammad's portfolio?",
        error: error.message,
      });
    }
  });

  // API Route: Contact Inquiry endpoint
  app.post("/api/contact", (req, res) => {
    const { name, email, projectType, message } = req.body;
    if (!name || !email || !message) {
      return res.status(400).json({ success: false, error: "Missing required contact details." });
    }

    console.log(`[CONTACT INQUIRY RECEIVED] From: ${name} (${email}) | Project: ${projectType}`);
    res.json({
      success: true,
      confirmationMessage: `Hammad AI has logged your transmission, ${name}! Your inquiry regarding "${projectType || "Digital Consultation"}" has been routed to Hammad's primary portal.`,
    });
  });

  // Vite dev server or static dist serving
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Hammad AI Command Center server listening at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
});
