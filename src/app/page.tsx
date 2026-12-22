import StudioWorkspace from "@/components/StudioWorkspace";
import { ProjectProvider } from "@/context/ProjectContext";

export default function Home() {
  return (
    <ProjectProvider>
      <div className="flex min-h-screen flex-col">
        <StudioWorkspace />
      </div>
    </ProjectProvider>
  );
}