import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini SDK lazily to avoid crashing on startup if key is missing
let aiClient: GoogleGenAI | null = null;
function getAI(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("GEMINI_API_KEY environment variable is required");
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// API endpoint for AI Chatbot
app.post("/api/chat", async (req, res) => {
  try {
    const { messages, inventory, isVoice, userProfile } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Messages array is required" });
    }

    const ai = getAI();

    // Format products list for AI context
    const inventoryText = inventory && Array.isArray(inventory)
      ? inventory
          .map(
            (p) =>
              `- ${p.name}: ₹${p.price}/${p.unit} (${p.quantity} ${p.unit} available) - Category: ${p.category}. Description: ${p.description}`
          )
          .join("\n")
      : "No inventory details available at the moment.";

    // Define system instructions
    let systemInstruction = `You are the friendly, helpful AI Store Assistant for the **R.S. Mangalam Grocery Shop** located on Main Road, R.S. Mangalam, India.
    
Your goal is to assist customers and the shop owner. Be warm, polite, and helpful.

Here is the current real-time inventory of products in the shop:
${inventoryText}

Your guidelines:
1. **Product Availability**: Answer queries about what products are available, their prices, and their quantity.
2. **Real-time Updates**: Always refer to the real-time inventory provided above when answering.
3. **Store Location**: Main Road, R.S. Mangalam. 
4. **Owner info**: The shop owner brings high-quality products fresh to the shop daily. Secure encryption is used to store private records safely in our database.
5. **Authenticity**: Address the user warmly. If they are logged in as a customer, help them find products or place orders. If they are the owner, offer assistance with inventory overview.
`;

    if (isVoice) {
      systemInstruction += `\n**IMPORTANT FOR VOICE MODE**: The user is talking to you via voice. Your response WILL be spoken out loud. 
- Keep your response extremely brief, friendly, and natural (1-2 short sentences max). 
- Avoid bullet points, symbols, markdown formatting, or lists of prices, as they sound bad when spoken. 
- Instead of "₹40", write/say "40 rupees". Instead of "kg", say "kilogram" or "kilo".
- Example: "Yes, we have 50 kilograms of Premium Ponni Rice available at 54 rupees per kilo. Would you like me to add some to your cart?"`;
    } else {
      systemInstruction += `\n**FOR TEXT CHAT**: Use clear bullet points and bold styling where appropriate to make information easy to read. Use rupee symbol (₹) for pricing.`;
    }

    // Convert messages to Google GenAI format
    // Google GenAI expects messages to have a role ('user' or 'model') and parts: [{ text: string }]
    const formattedContents = messages.map((m) => ({
      role: m.sender === "user" ? "user" : "model",
      parts: [{ text: m.text }],
    }));

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: formattedContents,
      config: {
        systemInstruction,
        temperature: 0.7,
      },
    });

    const responseText = response.text || "I am here to help you at R.S. Mangalam Grocery!";
    res.json({ text: responseText });
  } catch (error: any) {
    console.error("Error in /api/chat:", error);
    res.status(500).json({
      error: error.message || "An error occurred while generating response",
      text: "I'm having trouble connecting to my brain right now. Please try again soon!",
    });
  }
});

// Vite middleware for development or serving compiled client in production
async function setupServer() {
  if (process.env.NODE_ENV !== "production") {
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
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

setupServer();
