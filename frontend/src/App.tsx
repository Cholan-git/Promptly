import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AIStatusProvider } from "@/hooks/useAIStatus";
import { ThemeProvider } from "@/hooks/useTheme";
import { ToastProvider } from "@/hooks/useToast";
import { AppLayout } from "@/layouts/AppLayout";
import { CreateProjectPage } from "@/pages/CreateProjectPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { DiscoveryPage } from "@/pages/DiscoveryPage";
import { DocumentsPage } from "@/pages/DocumentsPage";
import { LandingPage } from "@/pages/LandingPage";
import { ProjectsPage } from "@/pages/ProjectsPage";
import { SettingsPage } from "@/pages/SettingsPage";
import { SpecificationPage } from "@/pages/SpecificationPage";

function WorkspaceRoute({ children }: { children: React.ReactNode }) {
  return <AppLayout>{children}</AppLayout>;
}

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AIStatusProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route
                path="/dashboard"
                element={
                  <WorkspaceRoute>
                    <DashboardPage />
                  </WorkspaceRoute>
                }
              />
              <Route
                path="/projects"
                element={
                  <WorkspaceRoute>
                    <ProjectsPage />
                  </WorkspaceRoute>
                }
              />
              <Route
                path="/projects/new"
                element={
                  <WorkspaceRoute>
                    <CreateProjectPage />
                  </WorkspaceRoute>
                }
              />
              <Route
                path="/projects/:projectId/discovery"
                element={
                  <WorkspaceRoute>
                    <DiscoveryPage />
                  </WorkspaceRoute>
                }
              />
              <Route
                path="/projects/:projectId/specification"
                element={
                  <WorkspaceRoute>
                    <SpecificationPage />
                  </WorkspaceRoute>
                }
              />
              <Route
                path="/projects/:projectId/documents"
                element={
                  <WorkspaceRoute>
                    <DocumentsPage />
                  </WorkspaceRoute>
                }
              />
              <Route
                path="/settings"
                element={
                  <WorkspaceRoute>
                    <SettingsPage />
                  </WorkspaceRoute>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AIStatusProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
