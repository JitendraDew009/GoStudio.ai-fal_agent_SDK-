import Header from "@/components/Header";
import StudioWorkspace from "@/components/StudioWorkspace";
import { ProjectProvider } from "@/context/ProjectContext";

export default function Home() {
  return (
    <ProjectProvider>
      <div className="flex min-h-screen flex-col">
        <Header />

        <main className="flex flex-1 flex-col">
          <StudioWorkspace />
        </main>
      </div>
    </ProjectProvider>
  );
}