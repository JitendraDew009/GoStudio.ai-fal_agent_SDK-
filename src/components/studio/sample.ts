import type { Conversation } from "@/types/conversation";

export async function sampleProject(): Promise<Conversation> {
  const [original, ...versions] = await Promise.all(
    ["original", "daylight", "sunset", "campaign"].map(async (name) => {
      const response = await fetch("/photos/" + name + ".webp");
      if (!response.ok) throw new Error("Sample unavailable");
      return response.blob();
    }),
  );
  const createdAt = new Date().toISOString();
  const prompt = "Create a premium perfume ad for Instagram.";
  return {
    id: crypto.randomUUID(),
    sample: true,
    title: "Azeel — Golden Hour",
    createdAt,
    updatedAt: createdAt,
    productImage: new File([original], "azeel.webp", { type: original.type }),
    brief: {
      prompt,
      platform: "Instagram",
      style: "Premium",
      preserveProduct: true,
    },
    generationPrompt: prompt,
    messages: [
      { id: crypto.randomUUID(), createdAt, role: "user", content: prompt },
      {
        id: crypto.randomUUID(),
        createdAt,
        role: "assistant",
        content:
          "Here’s a warm, golden-hour example. Compare it with your original or select another version.",
      },
    ],
    generatedMedia: versions.map((blob) => ({
      id: crypto.randomUUID(),
      type: "image",
      blob,
      createdAt,
      mimeType: blob.type,
    })),
  };
}
