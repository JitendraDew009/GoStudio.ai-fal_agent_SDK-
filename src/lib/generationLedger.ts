import { hostedLedgerConfig } from "./hostedLedgerConfig";

export type Reservation = { error?: string; lease?: string; requestId?: string };
type Awaitable<T> = T | Promise<T>;
export interface GenerationLedger {
  reserve(
    owner: string,
    id: string,
    fingerprint: string,
    limit: number,
    approved: boolean,
  ): Awaitable<Reservation>;
  abandon(lease: string): Awaitable<void>;
  rejected(lease: string): Awaitable<void>;
  submitting(lease: string): Awaitable<void>;
  accept(lease: string, request: string): Awaitable<void>;
  owns(owner: string, request: string): Awaitable<boolean>;
  finish(
    owner: string,
    request: string,
    phase: "completed" | "failed",
  ): Awaitable<void>;
}

export class HostedGenerationLedger implements GenerationLedger {
  constructor(
    private config: NonNullable<ReturnType<typeof hostedLedgerConfig>>,
  ) {}

  private async call(
    action: string,
    args: Record<string, string | number | boolean> = {},
  ): Promise<unknown> {
    const { url, key } = this.config;
    const result = await fetch(url + "/rest/v1/rpc/studio_generation_ledger", {
      method: "POST",
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ action, args }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(5000),
    });
    if (!result.ok) throw Error("Generation job storage is unavailable.");
    return result.json();
  }

  async ready() {
    return (await this.call("ready")) === true;
  }
  async reserve(
    owner: string,
    id: string,
    fingerprint: string,
    limit: number,
    approved: boolean,
  ) {
    const result = (await this.call("reserve", {
      owner,
      id,
      fingerprint,
      limit,
      approved,
    })) as Reservation | null;
    if (result && typeof result === "object") {
      if (typeof result.error === "string") return { error: result.error };
      if (typeof result.requestId === "string" && result.requestId)
        return { requestId: result.requestId };
      if (typeof result.lease === "string" && result.lease)
        return { lease: result.lease };
    }
    throw Error("Invalid generation reservation.");
  }
  async abandon(lease: string) {
    await this.change("abandon", { lease });
  }
  async rejected(lease: string) {
    await this.change("rejected", { lease });
  }
  async submitting(lease: string) {
    await this.change("submitting", { lease });
  }
  async accept(lease: string, request: string) {
    await this.change("accept", { lease, request });
  }
  async owns(owner: string, request: string) {
    return (await this.call("owns", { owner, request })) === true;
  }
  async finish(owner: string, request: string, phase: "completed" | "failed") {
    await this.change("finish", { owner, request, phase });
  }
  private async change(action: string, args: Record<string, string>) {
    if ((await this.call(action, args)) !== true)
      throw Error("Generation job update failed.");
  }
}

export async function withGenerationLedger<T>(
  fn: (db: GenerationLedger) => Awaitable<T>,
) {
  if (process.env.VERCEL === "1") {
    const config = hostedLedgerConfig();
    if (!config) throw Error("Hosted generation job storage is unavailable.");
    return await fn(new HostedGenerationLedger(config));
  }
  const { JobLedger, ledgerPath } = await import("./jobLedger");
  const db = new JobLedger(ledgerPath());
  try {
    return await fn(db);
  } finally {
    db.close();
  }
}
