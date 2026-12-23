import type { Platform, CreativeBrief } from "../types/creative";
export const formats = {
  Instagram: { "4:5": "Feed", "1:1": "Square", "9:16": "Story" },
  Facebook: {
    "1:1": "Feed",
    "4:5": "Portrait",
    "16:9": "Landscape",
    "9:16": "Story",
  },
  Website: { "16:9": "Wallpaper", "21:9": "Banner", "9:16": "Mobile" },
  Marketplace: { "1:1": "Listing", "4:5": "Portrait" },
} as const satisfies Record<Platform, Record<string, string>>;
export const dimensions = {
  "4:5": [1080, 1350],
  "1:1": [1080, 1080],
  "9:16": [1080, 1920],
  "16:9": [1920, 1080],
  "21:9": [2520, 1080],
} as const;
export type Ratio = keyof typeof dimensions;
export const platforms = Object.keys(formats) as Platform[];
export function isPlatform(value: unknown): value is Platform {
  return typeof value === "string" && Object.hasOwn(formats, value);
}
export function ratioFor(platform: Platform, ratio?: string | null): Ratio {
  return (
    ratio && Object.hasOwn(formats[platform], ratio)
      ? ratio
      : Object.keys(formats[platform])[0]
  ) as Ratio;
}
export function changePlatform(
  brief: CreativeBrief,
  platform: Platform,
  ratio?: string,
): CreativeBrief {
  return { ...brief, platform, ratio: ratioFor(platform, ratio) };
}
export function campaignName(platform: Platform, ratio: Ratio) {
  return (
    platform +
    " " +
    (formats[platform] as Record<string, string>)[ratio] +
    " · " +
    ratio
  );
}
