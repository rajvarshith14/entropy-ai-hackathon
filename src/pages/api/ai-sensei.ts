// @ts-nocheck
import { GoogleGenerativeAI } from "@google/generative-ai";

type ResponseData = {
  reply?: string;
  error?: string;
};

export default async function handler(req: any, res: any) {
  // Only allow POST
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { message } = req.body;

    // Validate message
    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ error: "Message is required and must be a string" });
    }

    // Check API key
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.error("❌ GEMINI_API_KEY is not set in environment variables");
      return res.status(500).json({ error: "API key not configured" });
    }

    console.log("✅ API key found");
    console.log("📨 Received message:", message);

    // Initialize Gemini
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    // Generate content
    const result = await model.generateContent(message);
    const responseText = result.response.text();

    if (!responseText) {
      return res.status(500).json({ error: "No response from AI" });
    }

    console.log("✅ AI Response:", responseText);

    return res.status(200).json({ reply: responseText });

  } catch (error: any) {
    console.error("❌ API Error:", error);
    console.error("Error message:", error?.message);
    console.error("Error details:", error);

    return res.status(500).json({
      error: error?.message || "Failed to generate response from AI"
    });
  }
}