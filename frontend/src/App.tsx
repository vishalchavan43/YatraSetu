import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { I18nProvider } from './i18n/I18nContext';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { AppShell, RequireAdmin, RequireAuth } from './components/layout/AppShell';
import {
  AboutPage,
  AnnouncementsPage,
  ContactFeedbackPage,
  DestinationDetailPage,
  ExplorePage,
  FacilitiesDirectoryPage,
  FaqPage,
  HomePage,
  NotFoundPage,
  PlanningGuidePage,
  PrivacyPolicyPage,
  PublicSharedGroupPage,
  TermsPage,
} from './pages/PublicPages';
import {
  ForgotPasswordPage,
  LoginPage,
  NotificationsPage,
  ProfilePage,
  RegisterPage,
  ResetPasswordPage,
  SecuritySettingsPage,
  VerifyEmailPage,
} from './pages/AuthAndAccountPages';
import {
  DashboardPage,
  PersonalChecklistPage,
  PlannerPage,
} from './pages/PilgrimDashboardAndPlannerPages';
import {
  CreateGroupPage,
  GroupItineraryPage,
  GroupMeetingPointsPage,
  GroupOverviewPage,
  GroupParticipantsPage,
  JoinGroupByLinkPage,
  MyGroupsPage,
} from './pages/GroupMemberPages';
import {
  OrganizerArchiveGroupPage,
  OrganizerDashboardPage,
  OrganizerInvitationsPage,
  OrganizerItineraryPage,
  OrganizerParticipantsPage,
  OrganizerSettingsPage,
  OrganizerShareSummaryPage,
  OrganizerTasksPage,
} from './pages/OrganizerPages';
import {
  AdminAnnouncementsPage,
  AdminAuditLogPage,
  AdminDestinationsPage,
  AdminFacilitiesPage,
  AdminFaqsPage,
  AdminGroupsPage,
  AdminOverviewPage,
  AdminReportsAndFeedbackPage,
  AdminSettingsPage,
  AdminUsersPage,
} from './pages/AdminPages';

const defaultQueryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 15_000,
    },
  },
});

export function YatraSetuRoutes() {
  return (
    <AppShell>
      <Routes>
        {/* 14+ Public Information & Auth Pages */}
        <Route path="/" element={<HomePage />} />
        <Route path="/explore" element={<ExplorePage />} />
        <Route path="/guide" element={<PlanningGuidePage />} />
        <Route path="/destinations/:slug" element={<DestinationDetailPage />} />
        <Route path="/facilities" element={<FacilitiesDirectoryPage />} />
        <Route path="/announcements" element={<AnnouncementsPage />} />
        <Route path="/faq" element={<FaqPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactFeedbackPage />} />
        <Route path="/privacy" element={<PrivacyPolicyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/shared/groups/:shareSlug" element={<PublicSharedGroupPage />} />
        <Route path="/planner" element={<PlannerPage />} />
        <Route path="/join/:inviteCode" element={<JoinGroupByLinkPage />} />

        {/* Auth Flows */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />

        {/* Authenticated Pilgrim Pages */}
        <Route
          path="/dashboard"
          element={
            <RequireAuth>
              <DashboardPage />
            </RequireAuth>
          }
        />
        <Route
          path="/checklist"
          element={
            <RequireAuth>
              <PersonalChecklistPage />
            </RequireAuth>
          }
        />
        <Route
          path="/notifications"
          element={
            <RequireAuth>
              <NotificationsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/profile"
          element={
            <RequireAuth>
              <ProfilePage />
            </RequireAuth>
          }
        />
        <Route
          path="/settings/security"
          element={
            <RequireAuth>
              <SecuritySettingsPage />
            </RequireAuth>
          }
        />

        {/* Group Member Pages */}
        <Route
          path="/groups"
          element={
            <RequireAuth>
              <MyGroupsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/groups/new"
          element={
            <RequireAuth>
              <CreateGroupPage />
            </RequireAuth>
          }
        />
        <Route
          path="/groups/:groupId"
          element={
            <RequireAuth>
              <GroupOverviewPage />
            </RequireAuth>
          }
        />
        <Route
          path="/groups/:groupId/participants"
          element={
            <RequireAuth>
              <GroupParticipantsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/groups/:groupId/itinerary"
          element={
            <RequireAuth>
              <GroupItineraryPage />
            </RequireAuth>
          }
        />
        <Route
          path="/groups/:groupId/meeting-points"
          element={
            <RequireAuth>
              <GroupMeetingPointsPage />
            </RequireAuth>
          }
        />

        {/* Group Organizer Pages */}
        <Route
          path="/organizer"
          element={
            <RequireAuth>
              <OrganizerDashboardPage />
            </RequireAuth>
          }
        />
        <Route
          path="/organizer/groups/:groupId/itinerary"
          element={
            <RequireAuth>
              <OrganizerItineraryPage />
            </RequireAuth>
          }
        />
        <Route
          path="/organizer/groups/:groupId/participants"
          element={
            <RequireAuth>
              <OrganizerParticipantsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/organizer/groups/:groupId/invitations"
          element={
            <RequireAuth>
              <OrganizerInvitationsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/organizer/groups/:groupId/tasks"
          element={
            <RequireAuth>
              <OrganizerTasksPage />
            </RequireAuth>
          }
        />
        <Route
          path="/organizer/groups/:groupId/settings"
          element={
            <RequireAuth>
              <OrganizerSettingsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/organizer/groups/:groupId/share"
          element={
            <RequireAuth>
              <OrganizerShareSummaryPage />
            </RequireAuth>
          }
        />
        <Route
          path="/organizer/groups/:groupId/archive"
          element={
            <RequireAuth>
              <OrganizerArchiveGroupPage />
            </RequireAuth>
          }
        />

        {/* Administrator Console Pages */}
        <Route
          path="/admin"
          element={
            <RequireAdmin>
              <AdminOverviewPage />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/users"
          element={
            <RequireAdmin>
              <AdminUsersPage />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/groups"
          element={
            <RequireAdmin>
              <AdminGroupsPage />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/destinations"
          element={
            <RequireAdmin>
              <AdminDestinationsPage />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/facilities"
          element={
            <RequireAdmin>
              <AdminFacilitiesPage />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/announcements"
          element={
            <RequireAdmin>
              <AdminAnnouncementsPage />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/faqs"
          element={
            <RequireAdmin>
              <AdminFaqsPage />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/reports"
          element={
            <RequireAdmin>
              <AdminReportsAndFeedbackPage />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/audit-logs"
          element={
            <RequireAdmin>
              <AdminAuditLogPage />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/settings"
          element={
            <RequireAdmin>
              <AdminSettingsPage />
            </RequireAdmin>
          }
        />

        {/* Catch-all 404 */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AppShell>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={defaultQueryClient}>
      <I18nProvider>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
              <YatraSetuRoutes />
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </I18nProvider>
    </QueryClientProvider>
  );
}
