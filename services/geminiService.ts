import { GoogleGenAI, Modality, Part } from "@google/genai";
import { MODELS, SYSTEM_INSTRUCTION } from "../constants";

// Helper to get client with current key
const getClient = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

export interface GenerateTextOptions {
  useSearch?: boolean;
  useFast?: boolean;
}

/**
 * Generates text response (Recipes, Advice, etc.)
 * Supports Image & Video inputs, Search Grounding, and Fast mode.
 */
export const generateText = async (
  prompt: string, 
  media?: { data: string; mimeType: string }, 
  options: GenerateTextOptions = {}
): Promise<string> => {
  const client = getClient();
  
  // Determine Model
  let model = MODELS.TEXT_REASONING; // Default to Gemini 3 Pro
  let tools: any[] | undefined = undefined;

  if (options.useSearch) {
    model = MODELS.TEXT_FAST; // Gemini 2.5 Flash for Search
    tools = [{ googleSearch: {} }];
  } else if (options.useFast) {
    model = MODELS.TEXT_FAST_LITE; // Gemini 2.5 Flash Lite for Speed
  }

  // If we have video data, we must use Pro (overrides Fast/Lite, but Search can theoretically work with multimodal if supported, 
  // currently safer to prioritize the reasoning model for video understanding unless search is explicitly requested on text only)
  if (media?.mimeType.startsWith('video/')) {
    model = MODELS.TEXT_REASONING;
  }

  // Use 'any' for parts to avoid strict type import issues in some environments
  const parts: any[] = [];
  
  if (media && media.data) {
    parts.push({
      inlineData: {
        data: media.data,
        mimeType: media.mimeType,
      },
    });
  }
  
  if (prompt) {
    parts.push({ text: prompt });
  } else if (parts.length === 0 && media) {
    // Smart default prompt for media-only requests
    parts.push({ text: "Analyze this image/video. Identify ingredients and suggest recipes, OR if it shows cooking in progress, critique the stage and warn of any safety hazards." });
  } else if (parts.length === 0) {
    parts.push({ text: "Hello Chef!" });
  }

  // Construct config dynamically to avoid passing undefined keys
  // CRITICAL: gemini-2.5-flash-lite does NOT support systemInstruction, so we must strictly omit it.
  const config: any = {};
  
  if (!options.useFast) {
    config.systemInstruction = SYSTEM_INSTRUCTION;
  }
  
  if (tools) {
    config.tools = tools;
  }

  try {
    const response = await client.models.generateContent({
      model,
      contents: { parts },
      config: config,
    });

    let text = response.text || "Sorry, I couldn't cook up an answer.";

    // Handle Search Grounding Sources
    if (response.candidates?.[0]?.groundingMetadata?.groundingChunks) {
      const chunks = response.candidates[0].groundingMetadata.groundingChunks;
      let sourcesList = "\n\n**Sources:**\n";
      let hasSources = false;
      chunks.forEach((chunk: any) => {
        if (chunk.web?.uri) {
          hasSources = true;
          sourcesList += `- [${chunk.web.title || 'Source'}](${chunk.web.uri})\n`;
        }
      });
      if (hasSources) {
        text += sourcesList;
      }
    }

    return text;
  } catch (error) {
    console.error("Text Gen Error:", error);
    throw error;
  }
};

/**
 * Generates Speech (TTS)
 */
export const generateSpeech = async (text: string): Promise<string | undefined> => {
  if (!text) return undefined;
  
  const client = getClient();
  try {
    const response = await client.models.generateContent({
      model: MODELS.TTS,
      // Wrap in array to ensure correct Content[] structure for TTS model
      contents: [{ parts: [{ text }] }],
      config: {
        // Use literal string 'AUDIO' to avoid potential enum import issues in browser environment
        responseModalities: ['AUDIO' as Modality],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });
    
    // Extract base64 audio
    return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  } catch (error) {
    console.error("TTS Error:", error);
    return undefined;
  }
};

/**
 * Generates an Image (Plating ideas)
 */
export const generateImage = async (prompt: string): Promise<string | undefined> => {
  const client = getClient();
  try {
    const response = await client.models.generateContent({
      model: MODELS.IMAGE_GEN,
      contents: { parts: [{ text: prompt }] },
      config: {
        imageConfig: {
          aspectRatio: "1:1",
          imageSize: "1K"
        }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return part.inlineData.data;
      }
    }
    return undefined;
  } catch (error) {
    console.error("Image Gen Error:", error);
    throw error;
  }
};

/**
 * Generates Video (Veo)
 * Requires User API Key Selection first.
 */
export const generateVideo = async (prompt: string, imageBase64?: string): Promise<string> => {
  // Check/Request Key
  const win = window as any;
  if (win.aistudio) {
     const hasKey = await win.aistudio.hasSelectedApiKey();
     if (!hasKey) {
        await win.aistudio.openSelectKey();
     }
  }

  const client = getClient();
  // Ensure prompt is never empty as Veo requires it or specific configs
  const safePrompt = prompt || "Animate this delicious food scene";

  try {
    let operation;
    
    if (imageBase64) {
      // Image-to-Video
      operation = await client.models.generateVideos({
        model: MODELS.VIDEO,
        prompt: safePrompt,
        image: {
          imageBytes: imageBase64,
          mimeType: 'image/jpeg', 
        },
        config: {
          numberOfVideos: 1,
          resolution: '720p',
          aspectRatio: '16:9'
        }
      });
    } else {
      // Text-to-Video
      operation = await client.models.generateVideos({
        model: MODELS.VIDEO,
        prompt: safePrompt,
        config: {
          numberOfVideos: 1,
          resolution: '720p',
          aspectRatio: '16:9'
        }
      });
    }

    // Polling loop
    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 5000));
      operation = await client.operations.getVideosOperation({ operation });
    }

    const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!videoUri) throw new Error("No video URI returned");

    // We must append the API key to fetch the binary content
    return `${videoUri}&key=${process.env.API_KEY}`;
  } catch (error) {
    console.error("Video Gen Error:", error);
    throw error;
  }
};