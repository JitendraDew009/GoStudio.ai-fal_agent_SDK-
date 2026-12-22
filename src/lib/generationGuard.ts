import { mkdir, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

// Local development generation safeguards
const LOCK_DIRECTORY = join(
  homedir(),
  ".product-studio",
  "generation-locks"
);

// Validate operation identifier
export function isValidOperationId(
  operationId: string
): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(
    operationId
  );
}

// Atomically reserve a generation operation
export async function reserveGeneration(
  operationId: string
): Promise<boolean> {
  if (!isValidOperationId(operationId)) {
    throw new Error(
      "Invalid generation operation ID."
    );
  }

  await mkdir(LOCK_DIRECTORY, {
    recursive: true,
    mode: 0o700,
  });

  const lockPath = join(
    LOCK_DIRECTORY,
    `${operationId}.json`
  );

  try {
    await writeFile(
      lockPath,
      JSON.stringify({
        operationId,
        createdAt: new Date().toISOString(),
      }),
      {
        flag: "wx",
        mode: 0o600,
      }
    );

    return true;
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      error.code === "EEXIST"
    ) {
      return false;
    }

    throw error;
  }
}