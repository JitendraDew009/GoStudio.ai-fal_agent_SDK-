// Supported media formats
export type MediaType = "image" | "video";

// Media generation source
export type MediaProvider = "mock" | "fal";

// Generated media information
export type GeneratedMedia = {
  context?: {
    messageIds: string[];
    brief: import("./creative").CreativeBrief;
    instructionOverrides?: import("./creative").InstructionOverrides | null;
  };
  platform?: import("./creative").Platform;
  ratio?: import("../lib/campaign").Ratio;
  id: string;

  // Remote media URL, when available
  url?: string;

  // Private Supabase Storage object path, never a signed URL.
  storagePath?: string;
  storageSize?: number;

  // Persistent local media
  blob?: Blob;

  type: MediaType;

  // Generation source
  provider?: MediaProvider;

  // Original generation instructions
  prompt?: string;

  // File information
  fileName?: string;

  mimeType?: string;

  // Generation timestamp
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
