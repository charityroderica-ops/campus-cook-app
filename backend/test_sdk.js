require('dotenv').config();
const { GoogleGenAI } = require('@google/genai');

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function test() {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-lite',
      contents: "Hello",
    });
    console.log("Success:", response);
  } catch (e) {
    console.log("Error status:", e.status);
    console.error("Error message:", e.message);
  }
}

test();
