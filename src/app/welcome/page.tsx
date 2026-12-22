import Icon from "@/components/ui/Icon";

const workflow = [
  {
    number: "01",
    title: "Upload",
    description:
      "Start with a clear product photo. JPG, PNG and WebP are supported.",
  },
  {
    number: "02",
    title: "Describe",
    description:
      "Choose a platform, style and the details you want to preserve.",
  },
  {
    number: "03",
    title: "Create",
    description:
      "Review your brief, approve it and compare the generated result.",
  },
];

export default function WelcomePage() {
  return (
    <main className="min-h-dvh overflow-hidden bg-background text-foreground">
      <header className="mx-auto flex h-20 max-w-[1440px] items-center justify-between px-5 sm:px-8">
        <a
          href="/welcome"
          className="flex items-center gap-3"
          aria-label="Product Studio home"
        >
          <span className="brand-mark flex h-10 w-10 items-center justify-center rounded-xl text-background">
            <Icon name="sparkles" size={20} />
          </span>
          <span className="text-lg font-semibold">
            Product Studio
          </span>
        </a>

        <nav
          aria-label="Welcome navigation"
          className="hidden items-center gap-2 sm:flex"
        >
          <a
            href="#how-it-works"
            className="rounded-xl px-4 py-2 text-sm text-muted transition hover:bg-surface-hover hover:text-foreground"
          >
            How it works
          </a>
          <a
            href="#examples"
            className="rounded-xl px-4 py-2 text-sm text-muted transition hover:bg-surface-hover hover:text-foreground"
          >
            Examples
          </a>
          <a
            href="/login"
            className="rounded-xl border border-border bg-surface px-4 py-2 text-sm font-medium transition hover:border-primary/40"
          >
            Sign in
          </a>
        </nav>

        <a
          href="/login"
          className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-[#07120f] sm:hidden"
        >
          Sign in
        </a>
      </header>

      <section className="mx-auto grid max-w-[1440px] items-center gap-10 px-5 py-10 sm:px-8 lg:min-h-[620px] lg:grid-cols-[minmax(0,0.78fr)_minmax(560px,1.22fr)] lg:py-14">
        <div>
          <div className="mb-5 flex items-center gap-2 text-sm font-semibold text-primary">
            <Icon name="sparkles" size={18} />
            AI product photography
          </div>
          <h1 className="max-w-xl text-[clamp(3rem,7vw,5.75rem)] font-semibold leading-[0.96] tracking-[-0.055em]">
            Turn product photos{" "}
            <span className="text-primary">
              into ads.
            </span>
          </h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-muted sm:text-lg">
            Upload a photo, describe the look, and compare
            your results side by side.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a
              href="/login"
              className="flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-[#07120f] transition hover:bg-primary-hover"
            >
              Start creating
              <Icon name="back" size={17} className="rotate-180" />
            </a>
            <a
              href="#examples"
              className="flex h-12 items-center justify-center rounded-xl border border-border bg-surface px-6 text-sm font-medium transition hover:border-primary/40"
            >
              View examples
            </a>
          </div>
        </div>

        <div className="relative min-h-[390px] overflow-hidden rounded-[24px] border border-border bg-surface p-3 sm:min-h-[520px] sm:p-5">
          <div className="studio-canvas-grid absolute inset-0" />
          <div className="relative grid h-full grid-cols-2 gap-3">
            <div className="relative min-h-[360px] overflow-hidden rounded-2xl border border-border bg-[linear-gradient(145deg,var(--surface-elevated),var(--surface))] sm:min-h-[480px]">
              <span className="absolute left-4 top-4 z-10 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium">
                Original
              </span>
              <div className="absolute bottom-[12%] left-1/2 h-[55%] w-[26%] -translate-x-1/2 rounded-t-2xl border border-border bg-surface-elevated shadow-2xl" />
              <div className="absolute bottom-[10%] left-1/2 h-[10%] w-[68%] -translate-x-1/2 rounded-lg border border-border bg-surface" />
            </div>
            <div className="relative min-h-[360px] overflow-hidden rounded-2xl border border-border bg-[radial-gradient(circle_at_50%_25%,rgba(251,191,36,0.20),transparent_28%),linear-gradient(145deg,#1c2430,#101318)] sm:min-h-[480px]">
              <span className="absolute right-4 top-4 z-10 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium">
                Generated preview
              </span>
              <div className="absolute bottom-[12%] left-1/2 h-[55%] w-[26%] -translate-x-1/2 rounded-t-2xl border border-primary/20 bg-primary/10 shadow-2xl" />
              <div className="absolute bottom-[10%] left-1/2 h-[10%] w-[68%] -translate-x-1/2 rounded-lg border border-border bg-surface" />
            </div>
          </div>
        </div>
      </section>

      <section
        id="how-it-works"
        className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8"
      >
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
          How it works
        </p>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {workflow.map((step) => (
            <article
              key={step.number}
              className="rounded-[20px] border border-border bg-surface p-6"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-primary">
                  {step.number}
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-border text-primary">
                  <Icon name="sparkles" size={16} />
                </span>
              </div>
              <h2 className="mt-8 text-xl font-semibold">
                {step.title}
              </h2>
              <p className="mt-2 text-sm leading-6 text-muted">
                {step.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section
        id="examples"
        className="mx-auto max-w-[1440px] px-5 pb-16 sm:px-8"
      >
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
          Creative directions
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ["Premium studio", "Product showcase"],
            ["Lifestyle", "Natural setting"],
            ["Marketplace", "Clean listing"],
          ].map(([title, subtitle]) => (
            <article
              key={title}
              className="min-h-52 rounded-[20px] border border-border bg-surface p-5"
            >
              <div className="h-32 rounded-2xl border border-border bg-[radial-gradient(circle_at_50%_30%,rgba(32,227,178,0.12),transparent_28%),var(--surface-elevated)]" />
              <h2 className="mt-4 text-base font-semibold">
                {title}
              </h2>
              <p className="mt-1 text-sm text-muted">
                {subtitle}
              </p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
