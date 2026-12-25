import type { Ratio } from "./campaign";
import type { Platform } from "@/types/creative";

export type GenerationApprovalSnapshot = {
  prompt: string;
  file: File;
  references: File[];
  ratio: Ratio;
  platform: Platform | null;
};

export type ApprovedGeneration = {
  snapshot: GenerationApprovalSnapshot;
  revision: number;
};

export function isApprovalCurrent(
  approved: ApprovedGeneration | null,
  current: GenerationApprovalSnapshot,
  revision: number,
): boolean {
  return (
    approved?.revision === revision &&
    approved.snapshot.prompt === current.prompt &&
    approved.snapshot.file === current.file &&
    approved.snapshot.platform === current.platform &&
    approved.snapshot.ratio === current.ratio &&
    approved.snapshot.references.length === current.references.length &&
    current.references.every(
      (file, index) => approved.snapshot.references[index] === file,
    )
  );
}
