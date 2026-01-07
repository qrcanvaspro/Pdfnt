
import { GoogleGenAI, Type } from "@google/genai";
import { AiAnalysisResult } from "../types";

export const analyzeImages = async (imageUrls: string[]): Promise<AiAnalysisResult> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const firstImageBase64 = imageUrls[0].split(',')[1];

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: [
      {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: firstImageBase64
            }
          },
          {
            text: "Analyze these images for a PDF document. Suggest a professional title, a short summary of the content, and 3-5 keywords/tags."
          }
        ]
      }
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          suggestedTitle: { type: Type.STRING },
          summary: { type: Type.STRING },
          tags: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          }
        },
        required: ["suggestedTitle", "summary", "tags"]
      }
    }
  });

  try {
    const text = response.text || '';
    return JSON.parse(text.trim()) as AiAnalysisResult;
  } catch (error) {
    return {
      suggestedTitle: "Image Document Collection",
      summary: "A collection of images converted to PDF.",
      tags: ["images", "document", "converted"]
    };
  }
};

/**
 * Removes background from an image using Gemini's image editing capabilities.
 */
export const removeBackground = async (imageDataUrl: string): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const base64Data = imageDataUrl.split(',')[1];
  const mimeType = imageDataUrl.split(';')[0].split(':')[1] || 'image/jpeg';

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [
        {
          inlineData: {
            data: base64Data,
            mimeType: mimeType,
          },
        },
        {
          text: 'Remove the entire background of this image. Identify the main subject and isolate it completely on a solid, clean, pure white background. Ensure no artifacts or "unusual" background elements remain. The output must be just the image.',
        },
      ],
    },
  });

  for (const candidate of response.candidates || []) {
    for (const part of candidate.content.parts) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
  }

  throw new Error("No image data returned from background removal service.");
};
