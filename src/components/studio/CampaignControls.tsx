"use client";
import { useRef } from "react";
import { usePreview } from "@/context/PreviewContext";
import { resolveBrief } from "@/lib/resolveBrief";
import {
  dimensions,
  formats,
  platforms,
  ratioFor,
  changePlatform,
  campaignName,
  type Ratio,
} from "@/lib/campaign";
import Icon from "../ui/Icon";

export default function CampaignControls({
  busy,
  version,
}: {
  busy: boolean;
  version: number;
}) {
  const { current, edit } = usePreview();
  const brief = resolveBrief(current.briefState, current.messages);
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <fieldset
      disabled={busy}
      className="campaign-bar flex min-w-0 items-center gap-2 text-xs"
    >
      <button
        type="button"
        aria-label="Choose campaign size"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
        className="min-w-0 flex-1"
      >
        <Icon name="fullscreen" size={15} />
        <span className="truncate">
          {brief.platform
            ? campaignName(
                brief.platform,
                ratioFor(brief.platform, brief.ratio),
              )
            : "Campaign size"}
        </span>
      </button>
      {version > 0 && (
        <button
          type="button"
          onClick={() =>
            edit({ useOriginal: !current.useOriginal, falConversationId: null })
          }
          title="Switch between original and selected version"
          aria-label="Switch edit source"
        >
          Source · {current.useOriginal ? "Original" : "V" + version}
        </button>
      )}
      <dialog
        aria-label="Campaign size"
        ref={dialog}
        className="m-auto max-h-[90dvh] w-[min(94vw,500px)] overflow-auto rounded-3xl border border-border bg-sidebar p-5 text-foreground shadow-2xl backdrop:bg-black/65 backdrop:backdrop-blur-sm"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Campaign size</h2>
          <button
            type="button"
            aria-label="Close sizes"
            onClick={() => dialog.current?.close()}
          >
            Close
          </button>
        </div>
        <p className="mt-2 text-sm leading-5 text-muted">
          Choose a shape for the next edit. Export sizes are shown in pixels.
        </p>
        {platforms.map((p) => (
          <section key={p} className="mt-4">
            <h3 className="mb-2 text-sm font-semibold">{p}</h3>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {Object.entries(formats[p]).map(([key, name]) => {
                const ratio = key as Ratio;
                const [w, h] = dimensions[ratio];
                return (
                  <button
                    type="button"
                    key={ratio}
                    aria-label={campaignName(p, ratio)}
                    aria-pressed={
                      brief.platform === p && ratioFor(p, brief.ratio) === ratio
                    }
                    onClick={() => {
                      edit({
                        briefState: changePlatform(brief, p, ratio),
                        confirmed: false,
                      });
                      dialog.current?.close();
                    }}
                  >
                    <span className="grid size-6 shrink-0 place-items-center">
                      <span
                        className="rounded-sm border-[1.5px] border-current"
                        style={{
                          width: (23 * w) / Math.max(w, h),
                          height: (23 * h) / Math.max(w, h),
                        }}
                      />
                    </span>
                    <span className="grid gap-1 text-left">
                      <strong>
                        {name} {key}
                      </strong>
                      <span className="text-[11px]">
                        {w} × {h}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </dialog>
    </fieldset>
  );
}
