// Supported media formats
export type MediaType = "image" | "video";

// Generated media information
export type GeneratedMedia = {
  id: string;
  url: string;
  type: MediaType;
  createdAt: string;
};

// Generation lifecycle
export type GenerationState =
  | {
      status: "idle";
    }
  | {
      status: "preparing";
    }
  | {
      status: "ready";
      prompt: string;
    }
  | {
      status: "generating";
      prompt: string;
      requestId: string;
    }
  | {
      status: "completed";
      prompt: string;
      media: GeneratedMedia[];
    }
  | {
      status: "failed";
      error: string;
    };

// Initial generation state
export const initialGenerationState: GenerationState = {
  status: "idle",
};