import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { LandingLayout } from "@/components/layout/LandingLayout";
import { AppLayout } from "@/components/layout/AppLayout";
import { LandingPage } from "../pages/landing/LandingPage";
import { LoginPage } from "../pages/auth/LoginPage";
import { RegisterPage } from "../pages/auth/RegisterPage";
import { DashboardPage } from "../pages/app/dashboard/DashboardPage";
import { DocumentsPage } from "../pages/app/documents/DocumentsPage";
import { WorkspacePage } from "../pages/app/workspace/WorkspacePage";
import { ChatPage } from "../pages/app/chat/ChatPage";
import { ComparisonPage } from "../pages/app/comparison/ComparisonPage";
import { AnalysisPage } from "../pages/app/analysis/AnalysisPage";
import { NotesPage } from "../pages/app/notes/NotesPage";
import { ReportsPage } from "../pages/app/reports/ReportsPage";
import { SettingsPage } from "../pages/app/settings/SettingsPage";
import { ProfilePage } from "../pages/app/profile/ProfilePage";
import { useAuth } from "@/context/AuthContext";

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

function RequireAuth({ children }: { children: React.ReactElement }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route
        element={
          <LandingLayout>
            <LandingPage />
          </LandingLayout>
        }
      >
        <Route index element={<Navigate to="/" replace />} />
        <Route element={<PublicRoute><LoginPage /></PublicRoute>} path="login" />
        <Route element={<PublicRoute><RegisterPage /></PublicRoute>} path="register" />
      </Route>

      <Route element={<AppLayout />}>
        <Route element={<RequireAuth />}>
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="documents" element={<DocumentsPage />} />
          <Route path="documents/:id" element={<div>Document Detail</div>} />
          <Route path="workspace" element={<WorkspacePage />} />
          <Route path="chat" element={<ChatPage />} />
          <Route path="chat/:id" element={<ChatPage />} />
          <Route path="compare" element={<ComparisonPage />} />
          <Route path="analysis" element={<AnalysisPage />} />
          <Route path="notes" element={<NotesPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
