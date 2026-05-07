import { GoogleGenAI } from "@google/genai";
import { Student } from "./types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function getAIPrediction(student: Student) {
  try {
    const prompt = `
      Analiza el rendimiento académico de ${student.name} basándote únicamente en su calificación promedio de ${student.averageGrade}%. 
      
      Escribe un informe breve (máximo 100 palabras) en español que evalúe si el promedio es satisfactorio o si requiere atención, proporcionando una recomendación breve orientada exclusivamente a mejorar o mantener esta calificación.
      
      No menciones otros datos como tiempo de conexión o entregas tardías. Usa un tono profesional.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
    });

    return response.text;
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Error al generar el análisis de IA. Por favor, intente más tarde.";
  }
}
