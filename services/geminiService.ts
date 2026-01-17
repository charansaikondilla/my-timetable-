
import { GoogleGenAI, Type } from "@google/genai";
import { AIResponse } from "../types";

export const getAIVibe = async (taskCount: number, currentSong: string): Promise<AIResponse> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const prompt = `The user has ${taskCount} tasks pending and is listening to "${currentSong}". 
  Provide a short "vibe check" (2-3 words) and a minimalist motivational quote (max 10 words) in JSON format.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            vibe: { type: Type.STRING },
            motivation: { type: Type.STRING },
          },
          required: ["vibe", "motivation"],
        },
      },
    });

    const result = JSON.parse(response.text);
    return result;
  } catch (error) {
    console.error("AI Vibe check failed", error);
    return {
      vibe: "Crimson Focus",
      motivation: "Keep pushing through the deep red light."
    };
  }
};
