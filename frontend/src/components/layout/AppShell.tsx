import React, { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Bell,
  CheckSquare,
  Compass,
  FolderKanban,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Shield,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../i18n/I18nContext';
import { GlobalSearchResponse, GroupSummary, SupportedLanguage } from '../../types/api';
import { LoadingState, YatraSetuLogo } from '../ui/CommonUI';

export function RequireAuth({ children }: { children?: React.ReactNode }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();
  if (loading) return <LoadingState message="Verifying your session..." />;
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }
  return children ? <>{children}</> : <Outlet />;
}

export function RequireAdmin({ children }: { children?: React.ReactNode }) {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  if (loading) return <LoadingState message="Verifying administrator permissions..." />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (!isAdmin) return <Navigate to="/dashboard" replace />;
  return children ? <>{children}</> : <Outlet />;
}

export function GroupSubNav({ group }: { group: GroupSummary }) {
  const base = `/groups/${group.id}`;
  const orgBase = `/organizer/groups/${group.id}`;
  const isOrg = group.myRole === 'ORGANIZER';

  const tabs = [
    { to: base, label: 'Overview', end: true },
    { to: `${base}/itinerary`, label: 'Itinerary', end: false },
    { to: `${base}/participants`, label: `Participants (${group.memberCount})`, end: false },
    { to: `${base}/meeting-points`, label: 'Meeting Points & Notes', end: false },
    ...(isOrg
      ? [
          { to: `${orgBase}/itinerary`, label: 'Edit Schedule', end: false },
          { to: `${orgBase}/tasks`, label: `Tasks (${group.openTaskCount})`, end: false },
          {
            to: `${orgBase}/invitations`,
            label:
              group.pendingJoinRequests > 0
                ? `Invites & Requests (${group.pendingJoinRequests})`
                : 'Invites & Requests',
            end: false,
          },
          { to: `${orgBase}/participants`, label: 'Manage Members', end: false },
          { to: `${orgBase}/share`, label: 'Share Summary', end: false },
          { to: `${orgBase}/settings`, label: 'Settings', end: false },
          { to: `${orgBase}/archive`, label: 'Archive', end: false },
        ]
      : []),
  ];

  return (
    <div className="border-b border-sand-200 bg-white">
      <div className="ys-container overflow-x-auto py-2">
        <nav aria-label="Group navigation" className="flex min-w-max gap-1.5">
          {tabs.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                  isActive
                    ? 'bg-navy-900 text-white'
                    : 'text-slate-600 hover:bg-sand-100 hover:text-navy-900'
                }`
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}

export function AdminSubNav() {
  const tabs = [
    { to: '/admin', label: 'Overview', end: true },
    { to: '/admin/destinations', label: 'Destinations', end: false },
    { to: '/admin/facilities', label: 'Facilities', end: false },
    { to: '/admin/announcements', label: 'Announcements', end: false },
    { to: '/admin/faqs', label: 'FAQs', end: false },
    { to: '/admin/reports', label: 'Reports & Feedback', end: false },
    { to: '/admin/users', label: 'Users & Roles', end: false },
    { to: '/admin/groups', label: 'Group Moderation', end: false },
    { to: '/admin/audit-logs', label: 'Audit Log', end: false },
    { to: '/admin/settings', label: 'Configuration', end: false },
  ];

  return (
    <div className="mb-6 overflow-x-auto rounded-xl border border-sand-200 bg-white p-2 shadow-sm">
      <nav aria-label="Administrator navigation" className="flex min-w-max gap-1">
        {tabs.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.end}
            className={({ isActive }) =>
              `rounded-lg px-3 py-2 text-xs font-semibold transition ${
                isActive ? 'bg-saffron-600 text-white' : 'text-slate-700 hover:bg-sand-100'
              }`
            }
          >
            {tab.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

export function AppShell({ children }: { children?: React.ReactNode }) {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { language, setLanguage, languageLabels, t } = useI18n();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedTerm, setDebouncedTerm] = useState('');
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedTerm(searchTerm.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [searchTerm]);

  const { data: unreadData } = useQuery({
    queryKey: ['unreadNotifications', user?.id],
    queryFn: () => apiRequest<{ count: number }>('/notifications/unread-count'),
    enabled: isAuthenticated && isOnline,
    refetchInterval: 45000,
  });

  const { data: searchResults, isFetching: searchLoading } = useQuery({
    queryKey: ['globalSearch', debouncedTerm],
    queryFn: () => apiRequest<GlobalSearchResponse>(`/search?q=${encodeURIComponent(debouncedTerm)}`),
    enabled: searchOpen && debouncedTerm.length >= 2,
  });

  const unreadCount = unreadData?.count ?? 0;

  const publicLinks = [
    { to: '/explore', label: t.nav.explore },
    { to: '/guide', label: t.nav.guide },
    { to: '/facilities', label: t.nav.directory },
    { to: '/announcements', label: t.nav.announcements },
    { to: '/faq', label: t.nav.faq },
  ];

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <div className="flex min-h-screen flex-col bg-sand-50">
      {/* Offline Low-Connectivity Banner */}
      {!isOnline && (
        <div role="status" className="border-b border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-950">
          <div className="ys-container flex flex-wrap items-center gap-2">
            <WifiOff className="h-4 w-4 shrink-0 text-amber-700" />
            <strong>{t.offline.bannerTitle}:</strong>
            <span>{t.offline.bannerBody}</span>
          </div>
        </div>
      )}

      {/* Top Navigation Header */}
      <header className="sticky top-0 z-40 border-b border-sand-200 bg-white/95 backdrop-blur">
        <div className="ys-container flex h-16 items-center justify-between gap-3">
          <div className="flex items-center gap-6">
            <Link to="/" className="shrink-0" onClick={() => setMobileOpen(false)}>
              <YatraSetuLogo />
            </Link>

            <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
              {publicLinks.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-2 text-sm font-medium transition ${
                      isActive ? 'bg-sand-100 text-navy-900 font-semibold' : 'text-slate-600 hover:bg-sand-50 hover:text-navy-900'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {/* Global Search Trigger */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label={t.common.search}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sand-300 bg-sand-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-sand-100"
            >
              <Search className="h-4 w-4 text-slate-500" />
              <span className="hidden sm:inline">{t.common.search}</span>
            </button>

            {/* Connectivity Pill */}
            <span
              title={isOnline ? 'Connected to server' : 'Offline mode'}
              className={`hidden items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium xl:inline-flex ${
                isOnline ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-100 text-amber-900'
              }`}
            >
              {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
              {isOnline ? t.offline.onlinePill : t.offline.offlinePill}
            </span>

            {/* Language Switcher (EN / हिन्दी / मराठी) */}
            <div className="flex items-center rounded-lg border border-sand-300 bg-white px-2 py-1">
              <Globe className="mr-1 h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              <label htmlFor="header-lang-select" className="sr-only">
                Select language
              </label>
              <select
                id="header-lang-select"
                value={language}
                onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
                className="bg-transparent text-xs font-semibold text-navy-900 focus:outline-none"
              >
                {(['en', 'hi', 'mr'] as SupportedLanguage[]).map((code) => (
                  <option key={code} value={code}>
                    {languageLabels[code]}
                  </option>
                ))}
              </select>
            </div>

            {isAuthenticated ? (
              <div className="hidden items-center gap-2 md:flex">
                <NavLink
                  to="/dashboard"
                  className={({ isActive }) =>
                    `rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                      isActive ? 'bg-navy-900 text-white' : 'bg-sand-100 text-navy-900 hover:bg-sand-200'
                    }`
                  }
                >
                  {t.nav.dashboard}
                </NavLink>
                <NavLink
                  to="/groups"
                  className={({ isActive }) =>
                    `rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                      isActive ? 'bg-navy-900 text-white' : 'text-slate-700 hover:bg-sand-100'
                    }`
                  }
                >
                  {t.nav.groups}
                </NavLink>
                <NavLink
                  to="/organizer"
                  className={({ isActive }) =>
                    `rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                      isActive ? 'bg-navy-900 text-white' : 'text-slate-700 hover:bg-sand-100'
                    }`
                  }
                >
                  {t.nav.organizer}
                </NavLink>
                {isAdmin && (
                  <NavLink
                    to="/admin"
                    className="inline-flex items-center gap-1 rounded-lg bg-saffron-100 px-2.5 py-1.5 text-xs font-semibold text-saffron-800 hover:bg-saffron-200"
                  >
                    <Shield className="h-3.5 w-3.5" />
                    {t.nav.admin}
                  </NavLink>
                )}
                <Link
                  to="/notifications"
                  aria-label={t.nav.notifications}
                  className="relative rounded-lg p-2 text-slate-600 hover:bg-sand-100 hover:text-navy-900"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-saffron-600 px-1 text-[10px] font-bold text-white">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </Link>
                <Link
                  to="/profile"
                  className="rounded-lg border border-sand-200 px-2.5 py-1.5 text-xs font-medium text-navy-900 hover:bg-sand-100"
                >
                  {user?.displayName.split(' ')[0]}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  title={t.nav.logout}
                  aria-label={t.nav.logout}
                  className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-700"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="hidden items-center gap-2 md:flex">
                <Link to="/login" className="ys-btn-secondary !px-3.5 !py-1.5 !text-xs">
                  {t.nav.login}
                </Link>
                <Link to="/register" className="ys-btn-primary !px-3.5 !py-1.5 !text-xs">
                  {t.nav.register}
                </Link>
              </div>
            )}

            {/* Mobile Drawer Toggle */}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="rounded-lg p-2 text-navy-900 hover:bg-sand-100 lg:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="border-t border-sand-200 bg-white px-4 py-4 shadow-lg lg:hidden">
            <div className="flex flex-col space-y-1.5">
              {publicLinks.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-navy-900 hover:bg-sand-100"
                >
                  {item.label}
                </Link>
              ))}
              <Link
                to="/planner"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-navy-900 hover:bg-sand-100"
              >
                {t.nav.planner}
              </Link>
              {isAuthenticated ? (
                <>
                  <div className="my-2 border-t border-sand-200" />
                  <Link to="/dashboard" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-semibold text-navy-900 hover:bg-sand-100">
                    {t.nav.dashboard}
                  </Link>
                  <Link to="/groups" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-navy-900 hover:bg-sand-100">
                    {t.nav.groups}
                  </Link>
                  <Link to="/checklist" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-navy-900 hover:bg-sand-100">
                    {t.nav.checklist}
                  </Link>
                  <Link to="/organizer" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-navy-900 hover:bg-sand-100">
                    {t.nav.organizer}
                  </Link>
                  <Link to="/notifications" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-navy-900 hover:bg-sand-100">
                    {t.nav.notifications} {unreadCount > 0 ? `(${unreadCount})` : ''}
                  </Link>
                  <Link to="/profile" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-navy-900 hover:bg-sand-100">
                    {t.nav.profile}
                  </Link>
                  <Link to="/settings/security" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-navy-900 hover:bg-sand-100">
                    {t.nav.security}
                  </Link>
                  {isAdmin && (
                    <Link to="/admin" onClick={() => setMobileOpen(false)} className="rounded-lg bg-saffron-50 px-3 py-2 text-sm font-semibold text-saffron-800">
                      {t.nav.admin}
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="mt-2 rounded-lg border border-red-200 px-3 py-2 text-left text-sm font-medium text-red-700"
                  >
                    {t.nav.logout}
                  </button>
                </>
              ) : (
                <div className="mt-3 grid grid-cols-2 gap-2 pt-2 border-t border-sand-200">
                  <Link to="/login" onClick={() => setMobileOpen(false)} className="ys-btn-secondary">
                    {t.nav.login}
                  </Link>
                  <Link to="/register" onClick={() => setMobileOpen(false)} className="ys-btn-primary">
                    {t.nav.register}
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Content Outlet */}
      <main id="main-content" className="flex-1 pb-20 md:pb-12">
        {children ?? <Outlet />}
      </main>

      {/* Mobile Bottom Quick Bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-sand-200 bg-white py-2 text-[11px] font-medium text-slate-600 md:hidden"
      >
        <NavLink to="/explore" className={({ isActive }) => `flex flex-col items-center gap-0.5 ${isActive ? 'text-saffron-700 font-semibold' : ''}`}>
          <Compass className="h-4 w-4" />
          <span>{t.nav.explore}</span>
        </NavLink>
        <NavLink to="/planner" className={({ isActive }) => `flex flex-col items-center gap-0.5 ${isActive ? 'text-saffron-700 font-semibold' : ''}`}>
          <FolderKanban className="h-4 w-4" />
          <span>{t.nav.planner}</span>
        </NavLink>
        <NavLink to={isAuthenticated ? '/groups' : '/login'} className={({ isActive }) => `flex flex-col items-center gap-0.5 ${isActive ? 'text-saffron-700 font-semibold' : ''}`}>
          <Users className="h-4 w-4" />
          <span>{t.nav.groups}</span>
        </NavLink>
        <NavLink to={isAuthenticated ? '/checklist' : '/guide'} className={({ isActive }) => `flex flex-col items-center gap-0.5 ${isActive ? 'text-saffron-700 font-semibold' : ''}`}>
          <CheckSquare className="h-4 w-4" />
          <span>{isAuthenticated ? t.nav.checklist : t.nav.guide}</span>
        </NavLink>
        {isAuthenticated && (
          <NavLink to="/dashboard" className={({ isActive }) => `flex flex-col items-center gap-0.5 ${isActive ? 'text-saffron-700 font-semibold' : ''}`}>
            <LayoutDashboard className="h-4 w-4" />
            <span>{t.nav.dashboard}</span>
          </NavLink>
        )}
      </nav>

      {/* Footer */}
      <footer className="border-t border-sand-200 bg-navy-950 text-slate-300">
        <div className="ys-container py-10">
          <div className="grid gap-8 md:grid-cols-4">
            <div className="md:col-span-2">
              <div className="flex items-center gap-2 text-white">
                <span className="text-lg font-bold tracking-tight">YatraSetu</span>
                <span className="text-xs text-saffron-500">• {t.brand.tagline}</span>
              </div>
              <p className="mt-3 max-w-lg text-xs leading-relaxed text-slate-400">
                {t.brand.independentNotice} Always cross-check bathing schedules, traffic diversions, and safety advisories with official district and state administration channels.
              </p>
            </div>
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-white">Pilgrimage Resources</h2>
              <ul className="mt-3 space-y-2 text-xs">
                <li><Link to="/explore" className="hover:text-white">Explore Nashik–Trimbakeshwar</Link></li>
                <li><Link to="/guide" className="hover:text-white">Pilgrimage Planning Guide</Link></li>
                <li><Link to="/facilities" className="hover:text-white">Facilities & Services Directory</Link></li>
                <li><Link to="/announcements" className="hover:text-white">Public Advisories</Link></li>
                <li><Link to="/faq" className="hover:text-white">Frequently Asked Questions</Link></li>
              </ul>
            </div>
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-white">Platform & Trust</h2>
              <ul className="mt-3 space-y-2 text-xs">
                <li><Link to="/about" className="hover:text-white">About YatraSetu</Link></li>
                <li><Link to="/contact" className="hover:text-white">Contact & Feedback</Link></li>
                <li><Link to="/privacy" className="hover:text-white">Privacy Policy</Link></li>
                <li><Link to="/terms" className="hover:text-white">Terms of Service</Link></li>
              </ul>
            </div>
          </div>
          <div className="mt-8 border-t border-navy-800 pt-6 text-xs text-slate-400 flex flex-wrap justify-between gap-2">
            <span>© {new Date().getFullYear()} YatraSetu. Free pilgrimage planning & group coordination platform.</span>
            <span>Emergency Helpline (India): Dial 112</span>
          </div>
        </div>
      </footer>

      {/* Global Search Modal */}
      {searchOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Global search"
          className="fixed inset-0 z-50 flex items-start justify-center bg-navy-950/60 p-4 pt-16"
        >
          <div className="ys-card w-full max-w-2xl overflow-hidden shadow-2xl">
            <div className="flex items-center gap-3 border-b border-sand-200 px-4 py-3">
              <Search className="h-5 w-5 text-saffron-600" />
              <input
                type="search"
                autoFocus
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={t.nav.searchPlaceholder}
                className="flex-1 bg-transparent text-sm text-navy-900 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="rounded-lg px-2 py-1 text-xs font-medium text-slate-500 hover:bg-sand-100"
              >
                ESC / Close
              </button>
            </div>
            <div className="max-h-[65vh] overflow-y-auto p-4">
              {debouncedTerm.length < 2 ? (
                <p className="py-6 text-center text-xs text-slate-500">
                  Type at least 2 characters to search across destinations, facilities, announcements, and FAQs.
                </p>
              ) : searchLoading ? (
                <LoadingState message="Searching directory..." />
              ) : searchResults ? (
                <div className="space-y-5 text-sm">
                  {searchResults.destinations.length === 0 &&
                    searchResults.facilities.length === 0 &&
                    searchResults.announcements.length === 0 &&
                    searchResults.faqs.length === 0 && (
                      <p className="py-6 text-center text-slate-500">
                        No matching records found for “{debouncedTerm}”.
                      </p>
                    )}

                  {searchResults.destinations.length > 0 && (
                    <div>
                      <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Destinations</h3>
                      <div className="space-y-1.5">
                        {searchResults.destinations.map((d) => (
                          <Link
                            key={d.id}
                            to={`/destinations/${d.slug}`}
                            onClick={() => setSearchOpen(false)}
                            className="block rounded-lg border border-sand-200 p-2.5 hover:bg-sand-50"
                          >
                            <div className="font-semibold text-navy-900">{d.name}</div>
                            <div className="text-xs text-slate-500">{d.city} • {d.summary}</div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {searchResults.facilities.length > 0 && (
                    <div>
                      <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Facilities & Services</h3>
                      <div className="space-y-1.5">
                        {searchResults.facilities.map((f) => (
                          <Link
                            key={f.id}
                            to={`/facilities?q=${encodeURIComponent(f.name)}`}
                            onClick={() => setSearchOpen(false)}
                            className="block rounded-lg border border-sand-200 p-2.5 hover:bg-sand-50"
                          >
                            <div className="font-semibold text-navy-900">{f.name}</div>
                            <div className="text-xs text-slate-500">{f.city} • {f.addressText}</div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {searchResults.announcements.length > 0 && (
                    <div>
                      <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Announcements</h3>
                      <div className="space-y-1.5">
                        {searchResults.announcements.map((a) => (
                          <Link
                            key={a.id}
                            to="/announcements"
                            onClick={() => setSearchOpen(false)}
                            className="block rounded-lg border border-sand-200 p-2.5 hover:bg-sand-50"
                          >
                            <div className="font-semibold text-navy-900">{a.title}</div>
                            <div className="text-xs text-slate-500">Source: {a.sourceName}</div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {searchResults.faqs.length > 0 && (
                    <div>
                      <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">FAQs</h3>
                      <div className="space-y-1.5">
                        {searchResults.faqs.map((f) => (
                          <Link
                            key={f.id}
                            to="/faq"
                            onClick={() => setSearchOpen(false)}
                            className="block rounded-lg border border-sand-200 p-2.5 hover:bg-sand-50"
                          >
                            <div className="font-semibold text-navy-900">{f.question}</div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
