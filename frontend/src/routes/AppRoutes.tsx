
import React from "react";
import {
  Routes,
  Route,
  Navigate,
  Outlet,
} from "react-router-dom";

import { useAuth } from "../context/AuthContext";

import { LandingPage } from "../pages/landing/LandingPage";
import { LoginPage } from "../pages/auth/LoginPage";
import { RegisterPage } from "../pages/auth/RegisterPage";

import { AppLayout } from "../components/layout/AppLayout";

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

function LoadingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
    </div>
  );
}

function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) return <LoadingScreen />;

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

function PublicRoute({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) return <LoadingScreen />;

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

export function AppRoutes() {
  return (
    <Routes>
      {/* Public landing page */}
      <Route path="/" element={<LandingPage />} />

      {/* Authentication */}
      <Route
        path="/login"
        element={
          <PublicRoute>
            <LoginPage />
          </PublicRoute>
        }
      />

      <Route
        path="/register"
        element={
          <PublicRoute>
            <RegisterPage />
          </PublicRoute>
        }
      />

      {/* Protected application */}
      <Route element={<AppLayout />}>
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<DashboardPage />} />

          <Route path="/documents" element={<DocumentsPage />} />

          <Route
            path="/documents/:id"
            element={<div>Document Detail</div>}
          />

          <Route path="/workspace" element={<WorkspacePage />} />

          <Route path="/chat" element={<ChatPage />} />

          <Route path="/chat/:id" element={<ChatPage />} />

          <Route path="/compare" element={<ComparisonPage />} />

          <Route path="/analysis" element={<AnalysisPage />} />

          <Route path="/notes" element={<NotesPage />} />

          <Route path="/reports" element={<ReportsPage />} />

          <Route path="/settings" element={<SettingsPage />} />

          <Route path="/profile" element={<ProfilePage />} />
        </Route>
      </Route>

      {/* Unknown routes */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
