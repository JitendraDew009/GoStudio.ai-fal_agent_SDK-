import Header from "@/components/Header";
import StudioWorkspace from "@/components/StudioWorkspace";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="flex flex-1 flex-col items-center justify-center px-6 py-12">
        <div className="text-center">
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
            Start with your product.
          </h1>

          <p className="mt-4 text-lg text-muted">
            Turn a product photo into your next advertisement.
          </p>
        </div>

        <StudioWorkspace />
      </main>
    </div>
  );
}