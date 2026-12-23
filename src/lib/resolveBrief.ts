import type { ConversationMessage } from "../types/conversation";
import type { CreativeBrief } from "../types/creative";
import { platforms, ratioFor, formats } from "./campaign";

// Apply only new instructions. A manual selection supersedes older messages.
export function resolveBrief(
  brief: CreativeBrief,
  messages: ConversationMessage[],
): CreativeBrief {
  const users = messages.filter((m) => m.role === "user");
  let next = { ...brief };
  for (const { content } of users.slice(brief.processed ?? 0)) {
    const lower = content.toLowerCase();
    function last<T extends string>(choices: readonly T[]) {
      let result: T | undefined,
        index = -1;
      for (const choice of choices) {
        const matches = Array.from(
          lower.matchAll(new RegExp("\\b" + choice.toLowerCase() + "\\b", "g")),
        ).filter(
          (m) =>
            !/(?:not|avoid|no|instead of|rather than)\s+$/.test(
              lower.slice(0, m.index),
            ),
        );
        const at = matches.at(-1)?.index ?? -1;
        if (at > index) {
          result = choice;
          index = at;
        }
      }
      return result;
    }
    const platform =
      last(platforms) ??
      (/\b(banner|wallpaper)\b/.test(lower) ? "Website" : next.platform);
    const style =
      last(["Premium", "Minimal", "Lifestyle"] as const) ?? next.style;
    let ratio = next.ratio;
    if (platform) {
      const placement = last(Object.values(formats[platform]));
      const requested =
        last(Object.keys(formats[platform])) ??
        Object.entries(formats[platform]).find(
          ([, name]) => name === placement,
        )?.[0];
      ratio = ratioFor(
        platform,
        requested ?? (platform === next.platform ? ratio : null),
      );
    }
    next = { ...next, platform, style, ratio };
  }
  return { ...next, processed: users.length };
}
