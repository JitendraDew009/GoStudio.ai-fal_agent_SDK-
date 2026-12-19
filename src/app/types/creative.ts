export type Platform =
  | "Instagram"
  | "Website"
  | "Marketplace";

export type VisualStyle =
  | "Premium"
  | "Minimal"
  | "Lifestyle";

export type CreativeBrief = {
  prompt: string;
  platform: Platform | null;
  style: VisualStyle | null;
  preserveProduct: boolean;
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