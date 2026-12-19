import Header from "@/components/Header";
import StudioWorkspace from "@/components/StudioWorkspace";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="flex flex-1 flex-col">
        <StudioWorkspace />
      </main>
    </div>
  );
}