import { useEffect, useRef, useState } from "react";
import Icon from "../ui/Icon";

export default function Appearance() {
  const ref = useRef<HTMLDialogElement>(null);
  const [theme, setTheme] = useState("dark");
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const query = matchMedia("(prefers-color-scheme: light)");
    const apply = () => {
      const choice = localStorage.getItem("product-studio-theme") || "dark";
      setTheme(choice);
      document.documentElement.dataset.theme =
        choice === "system" ? (query.matches ? "light" : "dark") : choice;
      const motion = localStorage.getItem("studio-motion") === "reduce";
      document.documentElement.dataset.motion = motion ? "reduce" : "auto";
      setReduce(motion);
    };
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, []);
  return (
    <>
      <button
        aria-label="Appearance settings"
        className="flex items-center gap-3 rounded-xl border border-border bg-surface p-2.5"
        onClick={() => ref.current?.showModal()}
      >
        <Icon name="settings" />
      </button>
      <dialog
        ref={ref}
        aria-label="Appearance"
        className="m-auto w-[94%] max-w-lg rounded-2xl border border-border bg-sidebar p-5 text-foreground backdrop:bg-black/70"
      >
        <form
          method="dialog"
          className="mb-6 flex justify-between text-xl font-semibold"
        >
          Appearance<button aria-label="Close settings">×</button>
        </form>
        <div className="grid grid-cols-3 gap-3">
          {["light", "dark", "system"].map((choice) => (
            <button
              key={choice}
              aria-pressed={theme === choice}
              className="rounded-xl border border-border p-2 capitalize aria-pressed:border-primary aria-pressed:text-primary"
              onClick={() => {
                localStorage.setItem("product-studio-theme", choice);
                setTheme(choice);
                document.documentElement.dataset.theme =
                  choice === "system"
                    ? matchMedia("(prefers-color-scheme: light)").matches
                      ? "light"
                      : "dark"
                    : choice;
              }}
            >
              <span
                className="mb-3 block aspect-[5/4] rounded-lg border border-border p-2"
                style={{
                  background:
                    choice === "system"
                      ? "linear-gradient(135deg,white 50%,#171a20 50%)"
                      : choice === "light"
                        ? "white"
                        : "#171a20",
                }}
              >
                <span className="block h-2 w-1/3 rounded bg-teal-400" />
                <span className="mt-3 block h-1/2 rounded bg-gray-500/30" />
              </span>
              {choice}
            </button>
          ))}
        </div>
        <label className="mt-6 flex justify-between border-t border-border pt-5">
          Reduce motion
          <input
            type="checkbox"
            className="w-5 accent-primary"
            checked={reduce}
            onChange={(e) => {
              const value = e.target.checked ? "reduce" : "auto";
              localStorage.setItem("studio-motion", value);
              document.documentElement.dataset.motion = value;
              setReduce(e.target.checked);
            }}
          />
        </label>
      </dialog>
    </>
  );
}
