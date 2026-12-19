export default function Header() {
  return (
    <header className="border-b border-border bg-background">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
        <div className="flex items-center gap-3">
          <div
            aria-hidden="true"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-xl text-white"
          >
            ◈
          </div>

          <span className="text-lg font-semibold tracking-tight">
            Product Studio
          </span>
        </div>

        <span className="text-sm text-muted">
          New project
        </span>
      </div>
    </header>
  );
}