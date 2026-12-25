export type Platform = "Facebook" | "Instagram" | "Website" | "Marketplace";

export type VisualStyle = "Premium" | "Minimal" | "Lifestyle";

export type CreativeBrief = {
  prompt: string;
  platform: Platform | null;
  style: VisualStyle | null;
  processed?: number;
  ratio?: import("../lib/campaign").Ratio;
  preserveProduct: boolean;
};

export type InstructionOverrides = {
  originalPrompt: string;
  refinements: string[];
};

export type ClarificationQuestion = {
  id: "platform" | "style";
  question: string;
  options: string[];
};

export const initialCreativeBrief: CreativeBrief = {
  prompt: "",
  platform: null,
  style: null,
  preserveProduct: true,
};
