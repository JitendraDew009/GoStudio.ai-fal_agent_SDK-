import { useEffect, useRef, useState } from "react";
import Wordmark from "../ui/Wordmark";
import Icon from "../ui/Icon";

const options = [
  {
    id: "light",
    name: "Light",
    description: "Brighten the workspace.",
    icon: "sun",
    tint: "bg-amber-400/15 text-amber-500",
  },
  {
    id: "dark",
    name: "Dark",
    description: "Dim the workspace.",
    icon: "moon",
    tint: "bg-indigo-400/15 text-indigo-400",
  },
  {
    id: "system",
    name: "System",
    description: "Follow your device theme.",
    icon: "display",
    tint: "bg-primary/10 text-primary",
  },
] as const;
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
        className="soft-scrollbar m-auto w-[94%] max-w-lg max-h-[94dvh] overflow-y-auto rounded-3xl border border-border bg-sidebar p-4 sm:p-6 text-foreground shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm"
      >
        <form method="dialog" className="mb-4 flex items-center gap-3">
          <span className="text-xl">
            <Wordmark compact />
          </span>
          <h2 className="flex-1 text-xl font-semibold tracking-tight">
            Appearance
          </h2>
          <button
            aria-label="Close settings"
            className="grid size-9 place-items-center rounded-full text-muted hover:bg-surface-hover hover:text-foreground"
          >
            <Icon name="plus" className="rotate-45" />
          </button>
        </form>
        <fieldset className="grid gap-2">
          <legend className="sr-only">Color theme</legend>
          {options.map(({ id, name, description, icon, tint }) => (
            <label
              key={id}
              className="flex cursor-pointer items-center gap-3 rounded-2xl border border-border bg-surface p-3 transition hover:bg-surface-hover has-checked:border-primary has-checked:bg-primary/5 has-focus-visible:ring-2 has-focus-visible:ring-primary"
            >
              <span
                className={
                  "grid size-10 shrink-0 place-items-center rounded-full " +
                  tint
                }
              >
                <Icon name={icon} size={22} />
              </span>
              <span className="flex-1">
                <span className="block font-semibold">{name}</span>
                <span
                  id={id + "-description"}
                  className="block text-xs sm:text-sm leading-5 text-muted"
                >
                  {description}
                </span>
              </span>
              <input
                type="radio"
                name="theme"
                aria-label={name}
                aria-describedby={id + "-description"}
                checked={theme === id}
                className="size-[18px] shrink-0 accent-primary"
                onChange={() => {
                  localStorage.setItem("product-studio-theme", id);
                  setTheme(id);
                  document.documentElement.dataset.theme =
                    id === "system"
                      ? matchMedia("(prefers-color-scheme: light)").matches
                        ? "light"
                        : "dark"
                      : id;
                }}
              />
            </label>
          ))}
        </fieldset>
        <label className="mt-5 flex cursor-pointer items-center gap-3 border-t border-border px-1 pt-5">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-elevated">
            <Icon name="motion" size={22} />
          </span>
          <span className="flex-1">
            <span className="block font-semibold">Reduce motion</span>
            <span
              id="motion-description"
              className="block text-xs sm:text-sm leading-5 text-muted"
            >
              Turn off interface animations.
            </span>
          </span>
          <input
            type="checkbox"
            role="switch"
            aria-label="Reduce motion"
            aria-describedby="motion-description"
            className="peer sr-only"
            checked={reduce}
            onChange={(e) => {
              const value = e.target.checked ? "reduce" : "auto";
              localStorage.setItem("studio-motion", value);
              document.documentElement.dataset.motion = value;
              setReduce(e.target.checked);
            }}
          />
          <span
            aria-hidden="true"
            className="flex h-6 w-11 shrink-0 items-center rounded-full bg-muted/50 p-[3px] transition peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-primary peer-focus-visible:ring-offset-2 peer-checked:[&>span]:translate-x-5"
          >
            <span className="size-[18px] rounded-full bg-white shadow-sm transition-transform" />
          </span>
        </label>
      </dialog>
    </>
  );
}
