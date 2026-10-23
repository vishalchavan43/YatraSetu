import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/client';
import { useToast } from '../context/ToastContext';
import { AdminSubNav } from '../components/layout/AppShell';
import { EmptyStateCard, LoadingState, PaginationBar, VerificationBadge } from '../components/ui/CommonUI';
import { ANNOUNCEMENT_CATEGORY_LABELS, FACILITY_CATEGORY_LABELS } from '../lib/constants';
import {
  AdminGroupItem,
  AdminOverview,
  AdminUserItem,
  Announcement,
  AnnouncementCategory,
  ApplicationSettingItem,
  AuditLogItem,
  ContentReportItem,
  Destination,
  Facility,
  FacilityCategory,
  FaqItem,
  FeedbackItem,
  FeedbackStatus,
  PagedResponse,
  PilgrimageEvent,
  PublicationStatus,
  ReportStatus,
  VerificationStatus,
} from '../types/api';

// 39. ADMIN OVERVIEW DASHBOARD (Real Database Metrics Only — Zero Fake Charts!)
export function AdminOverviewPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['adminOverview'],
    queryFn: () => apiRequest<AdminOverview>('/admin/overview'),
  });

  if (isLoading || !data) return <LoadingState />;

  const metrics = [
    { label: 'Active Users', value: data.activeUsers, sub: 'Manage accounts & roles', link: '/admin/users' },
    { label: 'Active Groups', value: data.activeGroups, sub: 'Group moderation', link: '/admin/groups' },
    { label: 'Published Destinations', value: data.publishedDestinations, sub: 'Public directory', link: '/admin/destinations' },
    { label: 'Published Facilities', value: data.publishedFacilities, sub: '13 service categories', link: '/admin/facilities' },
    { label: 'Published Advisories', value: data.publishedAnnouncements, sub: 'Public notices', link: '/admin/announcements' },
    { label: 'Pending Content Reports', value: data.pendingReportsCount, sub: 'Moderation queue', link: '/admin/reports' },
    { label: 'Open User Feedback', value: data.openFeedbackCount, sub: 'Awaiting review', link: '/admin/reports' },
  ];

  return (
    <div className="ys-container py-8 space-y-8">
      <AdminSubNav />
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-saffron-700">
          Platform Administration Console
        </span>
        <h1 className="mt-1 text-3xl font-extrabold text-navy-900">
          Live Platform Metrics & Moderation Overview
        </h1>
        <p className="text-sm text-slate-600">
          All figures below are live PostgreSQL counts. Sample seed records can be updated or replaced in each directory module before production launch.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((m) => (
          <Link key={m.label} to={m.link} className="ys-card p-5 transition hover:border-saffron-500">
            <span className="text-xs font-medium text-slate-500">{m.label}</span>
            <p className="mt-1 text-3xl font-extrabold text-navy-900">{m.value}</p>
            <span className="mt-1 inline-block text-xs text-saffron-700">{m.sub} →</span>
          </Link>
        ))}
      </div>

      <section className="ys-card p-6">
        <h2 className="text-base font-bold text-navy-900">
          Privacy-Safe Event Aggregates
        </h2>
        {Object.keys(data.aggregateEventsByType).length === 0 ? (
          <p className="mt-2 text-xs text-slate-500">No aggregate events recorded yet.</p>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {Object.entries(data.aggregateEventsByType).map(([k, v]) => (
              <div key={k} className="rounded-lg bg-sand-50 p-3 text-xs">
                <span className="font-mono font-semibold text-navy-900">{k}</span>
                <p className="mt-1 text-lg font-extrabold text-saffron-700">{v}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

// 40. ADMIN USER MANAGEMENT PAGE
export function AdminUsersPage() {
  const { pushToast } = useToast();
  const queryClient = useQueryClient();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);

  const { data, isLoading } = useQuery({
    queryKey: ['adminUsers', q, page],
    queryFn: () =>
      apiRequest<PagedResponse<AdminUserItem>>(
        `/admin/users?q=${encodeURIComponent(q)}&page=${page}&size=15`
      ),
  });

  return (
    <div className="ys-container py-8 space-y-5">
      <AdminSubNav />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-navy-900">User Management & Role Control</h1>
        <input
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(0);
          }}
          placeholder="Search email or display name..."
          className="ys-input max-w-xs"
        />
      </div>

      {isLoading ? (
        <LoadingState />
      ) : (
        <div className="space-y-3">
          {data?.content.map((u) => {
            const isAdminRole = u.roles.includes('ROLE_ADMIN');
            return (
              <div key={u.id} className="ys-card flex flex-wrap items-center justify-between gap-4 p-4 text-xs">
                <div>
                  <p className="text-sm font-bold text-navy-900">
                    {u.displayName} <span className="font-normal text-slate-500">({u.email})</span>
                  </p>
                  <p className="mt-0.5 text-slate-600">
                    Status: <strong>{u.active ? 'ACTIVE' : 'DEACTIVATED'}</strong> • Roles: {u.roles.join(', ')}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const nextRoles = isAdminRole
                        ? ['ROLE_PILGRIM']
                        : ['ROLE_PILGRIM', 'ROLE_ORGANIZER', 'ROLE_ADMIN'];
                      try {
                        await apiRequest(`/admin/users/${u.id}`, {
                          method: 'PUT',
                          body: JSON.stringify({ active: u.active, roles: nextRoles }),
                        });
                        queryClient.invalidateQueries({ queryKey: ['adminUsers'] });
                        pushToast('success', 'User roles updated.');
                      } catch (err) {
                        pushToast('error', err instanceof Error ? err.message : 'Role update blocked.');
                      }
                    }}
                    className="ys-btn-secondary !py-1.5 !text-xs"
                  >
                    {isAdminRole ? 'Remove Admin Role' : 'Grant Admin Role'}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await apiRequest(`/admin/users/${u.id}`, {
                          method: 'PUT',
                          body: JSON.stringify({ active: !u.active, roles: u.roles }),
                        });
                        queryClient.invalidateQueries({ queryKey: ['adminUsers'] });
                        pushToast('info', `Account active set to ${!u.active}.`);
                      } catch (err) {
                        pushToast('error', err instanceof Error ? err.message : 'Status change blocked.');
                      }
                    }}
                    className="ys-btn-danger !py-1.5 !text-xs"
                  >
                    {u.active ? 'Deactivate Account' : 'Reactivate Account'}
                  </button>
                </div>
              </div>
            );
          })}
          {data && <PaginationBar page={page} totalPages={data.totalPages} onPageChange={setPage} />}
        </div>
      )}
    </div>
  );
}

// 41. ADMIN GROUP MODERATION PAGE
export function AdminGroupsPage() {
  const { pushToast } = useToast();
  const queryClient = useQueryClient();
  const [q, setQ] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['adminGroups', q],
    queryFn: () =>
      apiRequest<PagedResponse<AdminGroupItem>>(`/admin/groups?q=${encodeURIComponent(q)}&size=20`),
  });

  return (
    <div className="ys-container py-8 space-y-5">
      <AdminSubNav />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-navy-900">Group Moderation</h1>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Filter group metadata..."
          className="ys-input max-w-xs"
        />
      </div>
      {isLoading ? (
        <LoadingState />
      ) : (
        <div className="space-y-3">
          {data?.content.map((g) => (
            <div key={g.id} className="ys-card flex flex-wrap items-center justify-between gap-4 p-4 text-xs">
              <div>
                <p className="text-sm font-bold text-navy-900">{g.name}</p>
                <p className="text-slate-600">
                  Destination: {g.destinationLabel} • Status: <strong>{g.status}</strong> ({g.moderationStatus}) • Members: {g.memberCount} • Organizer: {g.creatorEmail}
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const nextMod = g.moderationStatus === 'SUSPENDED' ? 'NORMAL' : 'SUSPENDED';
                  await apiRequest(`/admin/groups/${g.id}/moderation`, {
                    method: 'PUT',
                    body: JSON.stringify({
                      moderationStatus: nextMod,
                      groupStatus: g.status,
                      reason: `Admin set moderation status to ${nextMod}`,
                    }),
                  });
                  queryClient.invalidateQueries({ queryKey: ['adminGroups'] });
                  pushToast('info', `Group moderation set to ${nextMod}.`);
                }}
                className="ys-btn-secondary !py-1.5 !text-xs"
              >
                {g.moderationStatus === 'SUSPENDED' ? 'Restore Group' : 'Suspend Group'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// 42. ADMIN DESTINATION MANAGEMENT PAGE
export function AdminDestinationsPage() {
  const { pushToast } = useToast();
  const queryClient = useQueryClient();

  const [editing, setEditing] = useState<Destination | null>(null);
  const [slug, setSlug] = useState('');
  const [name, setName] = useState('');
  const [city, setCity] = useState('Nashik');
  const [summary, setSummary] = useState('');
  const [description, setDescription] = useState('');
  const [locationText, setLocationText] = useState('');
  const [sourceName, setSourceName] = useState('Nashik District Reference');
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>('ADMIN_REVIEWED');
  const [publicationStatus, setPublicationStatus] = useState<PublicationStatus>('PUBLISHED');
  const [sampleData, setSampleData] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['adminDestinations'],
    queryFn: () => apiRequest<PagedResponse<Destination>>('/admin/destinations?size=30'),
  });

  const loadForEdit = (d: Destination) => {
    setEditing(d);
    setSlug(d.slug);
    setName(d.name);
    setCity(d.city);
    setSummary(d.summary);
    setDescription(d.description);
    setLocationText(d.locationText || '');
    setSourceName(d.sourceName || '');
    setVerificationStatus(d.verificationStatus);
    setPublicationStatus(d.publicationStatus);
    setSampleData(d.sampleData);
  };

  return (
    <div className="ys-container py-8 space-y-6">
      <AdminSubNav />
      <div className="grid gap-8 lg:grid-cols-12">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const body = {
              eventId: editing?.eventId || null,
              slug,
              name,
              nameHi: editing?.nameHi || null,
              nameMr: editing?.nameMr || null,
              summary,
              description,
              locationText: locationText || city,
              city,
              latitude: editing?.latitude || null,
              longitude: editing?.longitude || null,
              visitingNotes: editing?.visitingNotes || null,
              accessibilityNotes: editing?.accessibilityNotes || null,
              sourceName,
              sourceUrl: editing?.sourceUrl || null,
              verificationStatus,
              publicationStatus,
              contentLanguage: 'en',
              sampleData,
            };
            if (editing) {
              await apiRequest(`/admin/destinations/${editing.id}`, {
                method: 'PUT',
                body: JSON.stringify(body),
              });
              pushToast('success', 'Destination updated.');
            } else {
              await apiRequest('/admin/destinations', {
                method: 'POST',
                body: JSON.stringify(body),
              });
              pushToast('success', 'Destination created.');
            }
            setEditing(null);
            setSlug('');
            setName('');
            setSummary('');
            setDescription('');
            queryClient.invalidateQueries({ queryKey: ['adminDestinations'] });
            queryClient.invalidateQueries({ queryKey: ['destinations'] });
          }}
          className="ys-card space-y-3 p-6 lg:col-span-5 h-fit"
        >
          <h1 className="text-lg font-bold text-navy-900">
            {editing ? `Edit Destination #${editing.id}` : 'Add Destination'}
          </h1>
          <input
            required
            placeholder="URL Slug (e.g., anjaneri-hills)"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            className="ys-input"
          />
          <input
            required
            placeholder="Destination Name *"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="ys-input"
          />
          <input
            required
            placeholder="City (e.g., Nashik / Trimbakeshwar)"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="ys-input"
          />
          <input
            required
            placeholder="Location / Precinct Text *"
            value={locationText}
            onChange={(e) => setLocationText(e.target.value)}
            className="ys-input"
          />
          <textarea
            required
            rows={2}
            placeholder="Short Summary *"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            className="ys-input"
          />
          <textarea
            required
            rows={3}
            placeholder="Full Description *"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="ys-input"
          />
          <input
            placeholder="Source Attribution"
            value={sourceName}
            onChange={(e) => setSourceName(e.target.value)}
            className="ys-input"
          />
          <select
            value={verificationStatus}
            onChange={(e) => setVerificationStatus(e.target.value as VerificationStatus)}
            className="ys-input"
          >
            <option value="PUBLIC_SOURCE_VERIFIED">Public Source Verified</option>
            <option value="ADMIN_REVIEWED">Admin Reviewed</option>
            <option value="COMMUNITY_SUBMITTED">Community Submitted</option>
            <option value="SAMPLE_UNVERIFIED">Sample / Unverified</option>
          </select>
          <select
            value={publicationStatus}
            onChange={(e) => setPublicationStatus(e.target.value as PublicationStatus)}
            className="ys-input"
          >
            <option value="PUBLISHED">Published</option>
            <option value="DRAFT">Draft</option>
            <option value="UNPUBLISHED">Unpublished</option>
          </select>
          <label className="flex items-center gap-1.5 text-xs">
            <input type="checkbox" checked={sampleData} onChange={(e) => setSampleData(e.target.checked)} />
            Mark as Sample Record
          </label>
          <div className="flex gap-2">
            <button type="submit" className="ys-btn-primary">
              {editing ? 'Update Destination' : 'Publish Destination'}
            </button>
            {editing && (
              <button type="button" onClick={() => setEditing(null)} className="ys-btn-secondary">
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="space-y-3 lg:col-span-7">
          {isLoading ? (
            <LoadingState />
          ) : (
            data?.content.map((d) => (
              <div key={d.id} className="ys-card p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <VerificationBadge status={d.verificationStatus} sampleData={d.sampleData} />
                  <span className="font-semibold">{d.publicationStatus}</span>
                </div>
                <p className="text-base font-bold text-navy-900">{d.name}</p>
                <p className="text-slate-600">{d.summary}</p>
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => loadForEdit(d)}
                    className="ys-btn-secondary !px-2.5 !py-1 !text-xs"
                  >
                    Edit / Verify
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/admin/destinations/${d.id}`, { method: 'DELETE' });
                      queryClient.invalidateQueries({ queryKey: ['adminDestinations'] });
                      pushToast('info', 'Destination deleted.');
                    }}
                    className="ys-btn-danger !px-2.5 !py-1 !text-xs"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

// 43. ADMIN FACILITY DIRECTORY MANAGEMENT PAGE
export function AdminFacilitiesPage() {
  const { pushToast } = useToast();
  const queryClient = useQueryClient();

  const [category, setCategory] = useState<FacilityCategory>('DRINKING_WATER');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [city, setCity] = useState('Nashik');
  const [addressText, setAddressText] = useState('');
  const [verifiedContact, setVerifiedContact] = useState('');
  const [sourceName, setSourceName] = useState('Municipal Public Reference');
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>('ADMIN_REVIEWED');

  const { data, isLoading } = useQuery({
    queryKey: ['adminFacilities'],
    queryFn: () => apiRequest<PagedResponse<Facility>>('/admin/facilities?size=30'),
  });

  return (
    <div className="ys-container py-8 space-y-6">
      <AdminSubNav />
      <div className="grid gap-8 lg:grid-cols-12">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await apiRequest('/admin/facilities', {
              method: 'POST',
              body: JSON.stringify({
                destinationId: null,
                name,
                category,
                description,
                addressText: addressText || city,
                city,
                latitude: null,
                longitude: null,
                verifiedContact: verifiedContact || null,
                accessibilityDetails: null,
                sourceName,
                sourceUrl: null,
                verificationStatus,
                publicationStatus: 'PUBLISHED',
                sponsored: false,
                sponsorshipDisclosure: null,
                contentLanguage: 'en',
                sampleData: false,
              }),
            });
            setName('');
            setDescription('');
            setAddressText('');
            setVerifiedContact('');
            queryClient.invalidateQueries({ queryKey: ['adminFacilities'] });
            queryClient.invalidateQueries({ queryKey: ['facilitiesDirectory'] });
            pushToast('success', 'Facility added to directory.');
          }}
          className="ys-card space-y-3 p-6 lg:col-span-5 h-fit"
        >
          <h1 className="text-lg font-bold text-navy-900">Add Directory Facility</h1>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as FacilityCategory)}
            className="ys-input"
          >
            {(Object.keys(FACILITY_CATEGORY_LABELS) as FacilityCategory[]).map((c) => (
              <option key={c} value={c}>
                {FACILITY_CATEGORY_LABELS[c]}
              </option>
            ))}
          </select>
          <input
            required
            placeholder="Facility Name *"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="ys-input"
          />
          <input
            required
            placeholder="City *"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="ys-input"
          />
          <input
            required
            placeholder="Address / Approach *"
            value={addressText}
            onChange={(e) => setAddressText(e.target.value)}
            className="ys-input"
          />
          <input
            placeholder="Verified Helpline / Contact (Optional — do not invent)"
            value={verifiedContact}
            onChange={(e) => setVerifiedContact(e.target.value)}
            className="ys-input"
          />
          <textarea
            required
            rows={2}
            placeholder="Description *"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="ys-input"
          />
          <select
            value={verificationStatus}
            onChange={(e) => setVerificationStatus(e.target.value as VerificationStatus)}
            className="ys-input"
          >
            <option value="PUBLIC_SOURCE_VERIFIED">Public Source Verified</option>
            <option value="ADMIN_REVIEWED">Admin Reviewed</option>
            <option value="SAMPLE_UNVERIFIED">Sample / Unverified</option>
          </select>
          <button type="submit" className="ys-btn-primary">
            Publish Facility
          </button>
        </form>

        <div className="space-y-3 lg:col-span-7">
          {isLoading ? (
            <LoadingState />
          ) : (
            data?.content.map((f) => (
              <div key={f.id} className="ys-card flex items-start justify-between gap-3 p-4 text-xs">
                <div>
                  <span className="font-bold text-saffron-700">{FACILITY_CATEGORY_LABELS[f.category]}</span>
                  <p className="text-sm font-bold text-navy-900">{f.name}</p>
                  <p className="text-slate-600">{f.description}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiRequest(`/admin/facilities/${f.id}`, { method: 'DELETE' });
                    queryClient.invalidateQueries({ queryKey: ['adminFacilities'] });
                    pushToast('info', 'Facility removed.');
                  }}
                  className="ys-btn-danger !px-2.5 !py-1 !text-xs"
                >
                  Delete
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

// 44. ADMIN ANNOUNCEMENT MANAGEMENT PAGE
export function AdminAnnouncementsPage() {
  const { pushToast } = useToast();
  const queryClient = useQueryClient();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<AnnouncementCategory>('TRAVEL_GUIDANCE');
  const [sourceName, setSourceName] = useState('YatraSetu Platform Editorial');
  const [sourceUrl, setSourceUrl] = useState('');
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>('ADMIN_REVIEWED');

  const { data, isLoading } = useQuery({
    queryKey: ['adminAnnouncements'],
    queryFn: () => apiRequest<PagedResponse<Announcement>>('/admin/announcements?size=25'),
  });

  return (
    <div className="ys-container py-8 space-y-6">
      <AdminSubNav />
      <div className="grid gap-8 lg:grid-cols-12">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await apiRequest('/admin/announcements', {
              method: 'POST',
              body: JSON.stringify({
                title,
                content,
                category,
                expirationDate: null,
                sourceName,
                sourceUrl: sourceUrl || null,
                verificationStatus,
                publicationStatus: 'PUBLISHED',
                contentLanguage: 'en',
                sampleData: false,
              }),
            });
            setTitle('');
            setContent('');
            setSourceUrl('');
            queryClient.invalidateQueries({ queryKey: ['adminAnnouncements'] });
            queryClient.invalidateQueries({ queryKey: ['announcements'] });
            pushToast('success', 'Advisory published.');
          }}
          className="ys-card space-y-3 p-6 lg:col-span-5 h-fit"
        >
          <h1 className="text-lg font-bold text-navy-900">Publish Public Announcement</h1>
          <input
            required
            placeholder="Announcement Title *"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="ys-input"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as AnnouncementCategory)}
            className="ys-input"
          >
            {(Object.keys(ANNOUNCEMENT_CATEGORY_LABELS) as AnnouncementCategory[]).map((c) => (
              <option key={c} value={c}>
                {ANNOUNCEMENT_CATEGORY_LABELS[c]}
              </option>
            ))}
          </select>
          <textarea
            required
            rows={4}
            placeholder="Advisory body *"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="ys-input"
          />
          <input
            required
            placeholder="Source Attribution *"
            value={sourceName}
            onChange={(e) => setSourceName(e.target.value)}
            className="ys-input"
          />
          <input
            placeholder="Official Reference URL (Optional)"
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            className="ys-input"
          />
          <select
            value={verificationStatus}
            onChange={(e) => setVerificationStatus(e.target.value as VerificationStatus)}
            className="ys-input"
          >
            <option value="PUBLIC_SOURCE_VERIFIED">Public Source Verified</option>
            <option value="ADMIN_REVIEWED">Admin Reviewed</option>
          </select>
          <button type="submit" className="ys-btn-primary">
            Publish Announcement
          </button>
        </form>

        <div className="space-y-3 lg:col-span-7">
          {isLoading ? (
            <LoadingState />
          ) : (
            data?.content.map((a) => (
              <div key={a.id} className="ys-card p-4 space-y-2 text-xs">
                <VerificationBadge status={a.verificationStatus} sampleData={a.sampleData} />
                <p className="text-sm font-bold text-navy-900">{a.title}</p>
                <p className="text-slate-600">{a.content}</p>
                <button
                  type="button"
                  onClick={async () => {
                    await apiRequest(`/admin/announcements/${a.id}`, { method: 'DELETE' });
                    queryClient.invalidateQueries({ queryKey: ['adminAnnouncements'] });
                    pushToast('info', 'Announcement deleted.');
                  }}
                  className="ys-btn-danger !px-2.5 !py-1 !text-xs"
                >
                  Delete
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

// 45. ADMIN FAQ & CONTENT MANAGEMENT PAGE
export function AdminFaqsPage() {
  const { pushToast } = useToast();
  const queryClient = useQueryClient();

  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [category, setCategory] = useState('Coordination');
  const [displayOrder, setDisplayOrder] = useState(10);

  const { data: faqsPage, isLoading } = useQuery({
    queryKey: ['adminFaqs'],
    queryFn: () => apiRequest<PagedResponse<FaqItem>>('/admin/faqs?size=30'),
  });

  return (
    <div className="ys-container py-8 space-y-6">
      <AdminSubNav />
      <div className="grid gap-8 lg:grid-cols-12">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await apiRequest('/admin/faqs', {
              method: 'POST',
              body: JSON.stringify({
                question,
                answer,
                category,
                displayOrder,
                sourceName: 'YatraSetu Guide',
                verificationStatus: 'ADMIN_REVIEWED',
                publicationStatus: 'PUBLISHED',
                contentLanguage: 'en',
                sampleData: false,
              }),
            });
            setQuestion('');
            setAnswer('');
            queryClient.invalidateQueries({ queryKey: ['adminFaqs'] });
            queryClient.invalidateQueries({ queryKey: ['faqs'] });
            pushToast('success', 'FAQ added.');
          }}
          className="ys-card space-y-3 p-6 lg:col-span-5 h-fit"
        >
          <h1 className="text-lg font-bold text-navy-900">Add FAQ Entry</h1>
          <input
            required
            placeholder="Question *"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            className="ys-input"
          />
          <textarea
            required
            rows={3}
            placeholder="Answer *"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            className="ys-input"
          />
          <input
            required
            placeholder="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="ys-input"
          />
          <input
            type="number"
            value={displayOrder}
            onChange={(e) => setDisplayOrder(Number(e.target.value))}
            className="ys-input"
          />
          <button type="submit" className="ys-btn-primary">
            Save FAQ
          </button>
        </form>

        <div className="space-y-3 lg:col-span-7">
          {isLoading ? (
            <LoadingState />
          ) : (
            faqsPage?.content.map((f) => (
              <div key={f.id} className="ys-card flex items-start justify-between gap-3 p-4 text-xs">
                <div>
                  <span className="font-bold text-saffron-700">{f.category}</span>
                  <p className="text-sm font-bold text-navy-900">{f.question}</p>
                  <p className="mt-1 text-slate-600">{f.answer}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiRequest(`/admin/faqs/${f.id}`, { method: 'DELETE' });
                    queryClient.invalidateQueries({ queryKey: ['adminFaqs'] });
                    pushToast('info', 'FAQ removed.');
                  }}
                  className="ys-btn-danger !px-2.5 !py-1 !text-xs"
                >
                  Delete
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

// 46. ADMIN FEEDBACK & CONTENT REPORTS MODERATION PAGE
export function AdminReportsAndFeedbackPage() {
  const { pushToast } = useToast();
  const queryClient = useQueryClient();

  const { data: reports } = useQuery({
    queryKey: ['adminReports'],
    queryFn: () => apiRequest<PagedResponse<ContentReportItem>>('/admin/reports?size=25'),
  });

  const { data: feedback } = useQuery({
    queryKey: ['adminFeedback'],
    queryFn: () => apiRequest<PagedResponse<FeedbackItem>>('/admin/feedback?size=25'),
  });

  return (
    <div className="ys-container py-8 space-y-6">
      <AdminSubNav />
      <div className="grid gap-8 lg:grid-cols-2">
        <section className="space-y-4">
          <h1 className="text-xl font-extrabold text-navy-900">Content Inaccuracy Reports</h1>
          {!reports || reports.content.length === 0 ? (
            <EmptyStateCard title="No content reports" description="Flagged items appear here." />
          ) : (
            reports.content.map((r) => (
              <div key={r.id} className="ys-card p-4 space-y-2 text-xs">
                <div className="flex justify-between font-bold text-navy-900">
                  <span>
                    {r.targetType} #{r.targetId} — {r.reason}
                  </span>
                  <span className="text-saffron-700">{r.status}</span>
                </div>
                <p className="text-slate-700">{r.details}</p>
                <div className="flex gap-2 pt-1">
                  {(['REVIEWED_FIXED', 'DISMISSED'] as ReportStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={async () => {
                        await apiRequest(`/admin/reports/${r.id}`, {
                          method: 'PUT',
                          body: JSON.stringify({
                            status: st,
                            resolutionNote: `Reviewed and marked ${st}`,
                          }),
                        });
                        queryClient.invalidateQueries({ queryKey: ['adminReports'] });
                        queryClient.invalidateQueries({ queryKey: ['adminOverview'] });
                        pushToast('success', `Report marked ${st}.`);
                      }}
                      className="ys-btn-secondary !px-2.5 !py-1 !text-xs"
                    >
                      Mark {st}
                    </button>
                  ))}
                </div>
              </div>
            ))
          )}
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-extrabold text-navy-900">User Feedback Submissions</h2>
          {!feedback || feedback.content.length === 0 ? (
            <EmptyStateCard title="No feedback submissions yet" description="Contact & feedback messages appear here." />
          ) : (
            feedback.content.map((fb) => (
              <div key={fb.id} className="ys-card p-4 space-y-2 text-xs">
                <div className="flex justify-between font-bold text-navy-900">
                  <span>{fb.subject}</span>
                  <span className="text-emerald-700">{fb.status}</span>
                </div>
                <p className="text-slate-700">{fb.message}</p>
                <div className="flex gap-2 pt-1">
                  {(['IN_REVIEW', 'RESOLVED'] as FeedbackStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={async () => {
                        await apiRequest(`/admin/feedback/${fb.id}`, {
                          method: 'PUT',
                          body: JSON.stringify({ status: st, adminNotes: 'Reviewed by admin' }),
                        });
                        queryClient.invalidateQueries({ queryKey: ['adminFeedback'] });
                        queryClient.invalidateQueries({ queryKey: ['adminOverview'] });
                        pushToast('success', `Feedback marked ${st}.`);
                      }}
                      className="ys-btn-secondary !px-2.5 !py-1 !text-xs"
                    >
                      Mark {st}
                    </button>
                  ))}
                </div>
              </div>
            ))
          )}
        </section>
      </div>
    </div>
  );
}

// 47. ADMIN AUDIT LOG PAGE
export function AdminAuditLogPage() {
  const [page, setPage] = useState(0);
  const { data, isLoading } = useQuery({
    queryKey: ['adminAuditLogs', page],
    queryFn: () => apiRequest<PagedResponse<AuditLogItem>>(`/admin/audit-logs?page=${page}&size=25`),
  });

  return (
    <div className="ys-container py-8 space-y-5">
      <AdminSubNav />
      <h1 className="text-2xl font-extrabold text-navy-900">Security & Administrative Audit Log</h1>
      {isLoading ? (
        <LoadingState />
      ) : (
        <div className="space-y-2">
          {data?.content.map((log) => (
            <div key={log.id} className="ys-card flex flex-wrap justify-between gap-2 p-3.5 text-xs">
              <div>
                <span className="font-mono font-bold text-navy-900">{log.action}</span>{' '}
                <span className="text-slate-600">
                  ({log.entityType} {log.entityId || ''}) — {log.summary}
                </span>
              </div>
              <div className="text-slate-500">
                {log.actorEmail || 'System'} • {new Date(log.createdAt).toLocaleString()}
              </div>
            </div>
          ))}
          {data && <PaginationBar page={page} totalPages={data.totalPages} onPageChange={setPage} />}
        </div>
      )}
    </div>
  );
}

// 48. ADMIN APPLICATION CONFIGURATION & MULTI-PILGRIMAGE EVENTS PAGE
export function AdminSettingsPage() {
  const { pushToast } = useToast();
  const queryClient = useQueryClient();
  const [edits, setEdits] = useState<Record<string, string>>({});

  const { data: settings, isLoading } = useQuery({
    queryKey: ['adminSettings'],
    queryFn: () => apiRequest<ApplicationSettingItem[]>('/admin/settings'),
  });

  const { data: events } = useQuery({
    queryKey: ['adminEvents'],
    queryFn: () => apiRequest<PilgrimageEvent[]>('/admin/events'),
  });

  return (
    <div className="ys-container max-w-4xl py-8 space-y-6">
      <AdminSubNav />
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900">Application Configuration & Events</h1>
        <p className="text-sm text-slate-600">
          Update runtime platform parameters and multi-pilgrimage event definitions with full audit logging.
        </p>
      </div>
      {isLoading ? (
        <LoadingState />
      ) : (
        <div className="space-y-3">
          {settings?.map((s) => {
            const val = edits[s.settingKey] !== undefined ? edits[s.settingKey] : s.settingValue;
            return (
              <div key={s.settingKey} className="ys-card p-4 space-y-2 text-xs">
                <div className="font-mono font-bold text-navy-900">{s.settingKey}</div>
                {s.description && <p className="text-slate-500">{s.description}</p>}
                <div className="flex gap-2">
                  <input
                    value={val}
                    onChange={(e) => setEdits({ ...edits, [s.settingKey]: e.target.value })}
                    className="ys-input"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/admin/settings/${encodeURIComponent(s.settingKey)}`, {
                        method: 'PUT',
                        body: JSON.stringify({
                          settingValue: val,
                          description: s.description,
                          publicVisible: s.publicVisible,
                        }),
                      });
                      queryClient.invalidateQueries({ queryKey: ['adminSettings'] });
                      queryClient.invalidateQueries({ queryKey: ['platformStatus'] });
                      pushToast('success', `Saved setting ${s.settingKey}.`);
                    }}
                    className="ys-btn-primary !py-2 !text-xs"
                  >
                    Save
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {events && (
        <section className="ys-card p-6 space-y-3">
          <h2 className="text-base font-bold text-navy-900">Configured Pilgrimage Events (Multi-Event Architecture)</h2>
          {events.map((ev) => (
            <div key={ev.id} className="rounded-lg border border-sand-200 p-3.5 text-xs">
              <div className="flex justify-between font-bold text-navy-900">
                <span>{ev.name}</span>
                <span className="text-emerald-700">{ev.active ? 'Active' : 'Inactive'}</span>
              </div>
              <p className="mt-1 text-slate-600">{ev.region}, {ev.state} • {ev.description}</p>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
