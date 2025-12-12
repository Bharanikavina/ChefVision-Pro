export enum Sender {
  USER = 'user',
  AI = 'ai',
}

export enum MessageType {
  TEXT = 'text',
  RECIPE = 'recipe',
  IMAGE_GENERATION = 'image_generation',
  VIDEO_GENERATION = 'video_generation',
  ERROR = 'error',
}

export interface ChatMessage {
  id: string;
  sender: Sender;
  type: MessageType;
  content: string; // Markdown text or status message
  imageUrl?: string; // For user uploads or AI generated images
  videoUrl?: string; // For Veo outputs
  audioData?: string; // Base64 audio for TTS
  metadata?: any; // Extra data like recipe details
  isLoading?: boolean;
}

export interface Recipe {
  title: string;
  time: string;
  difficulty: string;
  ingredients: string[];
  steps: string[];
  tips: string;
}

export interface VideoGenerationConfig {
  prompt: string;
  model: string;
}

export interface ImageGenerationConfig {
  prompt: string;
  ratio: "1:1" | "16:9" | "9:16";
}

// Ensure global window augmentation for AI Studio key selection
declare global {
  interface Window {
    webkitAudioContext: typeof AudioContext;
  }
}