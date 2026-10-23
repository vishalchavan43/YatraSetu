import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  Calendar,
  CheckCircle2,
  CheckSquare,
  FolderPlus,
  Plus,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import {
  apiRequest,
  loadOfflineChecklistSnapshot,
  saveOfflineChecklistSnapshot,
} from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { CHECKLIST_CATEGORY_LABELS } from '../lib/constants';
import {
  ChecklistCategory,
  ChecklistItem,
  Destination,
  GeneratedPlanGuidance,
  GroupSummary,
  ItineraryItem,
  JoinRequestItem,
  NotificationItem,
  PagedResponse,
  TravelMode,
  UserPlan,
} from '../types/api';
import { ConfirmDialog, EmptyStateCard, LoadingState } from '../components/ui/CommonUI';

// 22. SIGNED-IN USER DASHBOARD PAGE
export function DashboardPage() {
  const { user, isAdmin } = useAuth();

  const { data: groups, isLoading: loadingGroups } = useQuery({
    queryKey: ['myGroups'],
    queryFn: () => apiRequest<GroupSummary[]>('/groups'),
  });

  const { data: plans } = useQuery({
    queryKey: ['myPlans'],
    queryFn: () => apiRequest<UserPlan[]>('/plans'),
  });

  const { data: myJoinRequests } = useQuery({
    queryKey: ['myJoinRequests'],
    queryFn: () => apiRequest<JoinRequestItem[]>('/groups/my-join-requests'),
  });

  const { data: upcomingItinerary } = useQuery({
    queryKey: ['upcomingItinerary'],
    queryFn: () => apiRequest<ItineraryItem[]>('/groups/upcoming-itinerary'),
  });

  const { data: checklist } = useQuery({
    queryKey: ['myChecklist'],
    queryFn: () => apiRequest<ChecklistItem[]>('/checklist'),
  });

  const { data: notifications } = useQuery({
    queryKey: ['dashboardNotifications'],
    queryFn: () => apiRequest<PagedResponse<NotificationItem>>('/notifications?size=4'),
  });

  if (loadingGroups) return <LoadingState message="Loading your YatraSetu dashboard..." />;

  const totalChecklist = checklist?.length ?? 0;
  const completedChecklist = checklist?.filter((c) => c.completed).length ?? 0;
  const checklistPct = totalChecklist > 0 ? Math.round((completedChecklist / totalChecklist) * 100) : 0;
  const pendingRequests = myJoinRequests?.filter((r) => r.status === 'PENDING') ?? [];

  return (
    <div className="ys-container py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-saffron-700">
            Pilgrim Coordination Hub
          </span>
          <h1 className="mt-0.5 text-2xl font-extrabold text-navy-900 sm:text-3xl">
            Namaste, {user?.displayName}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to="/groups/new" className="ys-btn-primary">
            <Users className="h-4 w-4" /> Create Group
          </Link>
          <Link to="/planner" className="ys-btn-secondary">
            <FolderPlus className="h-4 w-4" /> New Trip Plan
          </Link>
          {isAdmin && (
            <Link to="/admin" className="ys-btn-navy">
              Admin Console
            </Link>
          )}
        </div>
      </div>

      {/* Summary Metric Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="ys-card p-5">
          <span className="text-xs font-medium text-slate-500">Active Groups</span>
          <p className="mt-1 text-2xl font-extrabold text-navy-900">{groups?.length ?? 0}</p>
          <Link to="/groups" className="mt-2 inline-block text-xs font-semibold text-saffron-700 hover:underline">
            View or join groups →
          </Link>
        </div>
        <div className="ys-card p-5">
          <span className="text-xs font-medium text-slate-500">Saved Pilgrimage Plans</span>
          <p className="mt-1 text-2xl font-extrabold text-navy-900">{plans?.length ?? 0}</p>
          <Link to="/planner" className="mt-2 inline-block text-xs font-semibold text-saffron-700 hover:underline">
            Open planner →
          </Link>
        </div>
        <div className="ys-card p-5">
          <span className="text-xs font-medium text-slate-500">Checklist Readiness</span>
          <p className="mt-1 text-2xl font-extrabold text-navy-900">
            {completedChecklist}/{totalChecklist} ({checklistPct}%)
          </p>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-sand-200">
            <div className="h-full bg-emerald-600 transition-all" style={{ width: `${checklistPct}%` }} />
          </div>
        </div>
        <div className="ys-card p-5">
          <span className="text-xs font-medium text-slate-500">Pending Join Requests</span>
          <p className="mt-1 text-2xl font-extrabold text-navy-900">{pendingRequests.length}</p>
          <Link to="/organizer" className="mt-2 inline-block text-xs font-semibold text-saffron-700 hover:underline">
            Organizer hub →
          </Link>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left column: Groups & Upcoming Itinerary */}
        <div className="space-y-6 lg:col-span-7">
          <section className="ys-card p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-navy-900">My Pilgrimage Groups</h2>
              <Link to="/groups" className="text-xs font-semibold text-saffron-700 hover:underline">
                Manage / Join by Code →
              </Link>
            </div>
            {!groups || groups.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-sand-300 bg-sand-50/70 p-6 text-center">
                <p className="text-sm font-semibold text-navy-900">No pilgrimage groups yet</p>
                <p className="mt-1 text-xs text-slate-600">
                  Create a private group for your family or enter an invitation code from your organizer.
                </p>
                <div className="mt-4 flex justify-center gap-2.5">
                  <Link to="/groups/new" className="ys-btn-primary !py-2 !text-xs">
                    Create a Group
                  </Link>
                  <Link to="/groups" className="ys-btn-secondary !py-2 !text-xs">
                    Enter Invite Code
                  </Link>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {groups.map((g) => (
                  <Link
                    key={g.id}
                    to={`/groups/${g.id}`}
                    className="block rounded-xl border border-sand-200 p-4 transition hover:border-saffron-500"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-navy-900">{g.name}</span>
                      <span className="rounded-full bg-sand-100 px-2.5 py-0.5 text-[11px] font-semibold text-navy-900">
                        {g.myRole}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      {g.destinationLabel} • {g.arrivalDate} → {g.departureDate} • {g.totalHeadcount} total travelers
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </section>

          <section className="ys-card p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold text-navy-900">
              <Calendar className="h-5 w-5 text-saffron-600" />
              Upcoming Group Itinerary Entries
            </h2>
            {!upcomingItinerary || upcomingItinerary.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">
                Once your group adds schedule entries, they appear here in chronological order.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {upcomingItinerary.slice(0, 5).map((item) => (
                  <div key={item.id} className="rounded-lg border border-sand-200 p-3.5">
                    <div className="flex justify-between text-xs font-semibold text-saffron-700">
                      <span>{item.activityDate} {item.startTime ? `• ${item.startTime.slice(0, 5)}` : ''}</span>
                      <span>{item.groupName}</span>
                    </div>
                    <p className="mt-0.5 text-sm font-bold text-navy-900">{item.title}</p>
                    <p className="text-xs text-slate-600">{item.locationName}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right column: Saved Plans & Notifications */}
        <div className="space-y-6 lg:col-span-5">
          <section className="ys-card p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-navy-900">Upcoming Saved Plans</h2>
              <Link to="/planner" className="text-xs font-semibold text-saffron-700 hover:underline">
                Planner →
              </Link>
            </div>
            {!plans || plans.length === 0 ? (
              <p className="mt-3 text-xs text-slate-600">
                Use the Personalized Trip Planner to save dates, travel mode, and preparation items.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {plans.map((p) => (
                  <div key={p.id} className="rounded-lg border border-sand-200 p-3">
                    <div className="text-sm font-bold text-navy-900">{p.title}</div>
                    <div className="text-xs text-slate-600">
                      {p.destinationName} • {p.arrivalDate} to {p.departureDate} ({p.travelMode})
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="ys-card p-6">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-bold text-navy-900">
                <Bell className="h-4 w-4 text-saffron-600" />
                Recent Notifications
              </h2>
              <Link to="/notifications" className="text-xs font-semibold text-saffron-700 hover:underline">
                All →
              </Link>
            </div>
            <div className="mt-3 space-y-2.5">
              {notifications?.content.map((n) => (
                <div key={n.id} className="rounded-lg bg-sand-50 p-3 text-xs">
                  <p className="font-semibold text-navy-900">{n.title}</p>
                  <p className="mt-0.5 text-slate-600">{n.body}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

// 23. PERSONALIZED PILGRIMAGE PLANNER PAGE (Works for Guests via Preview AND Saves for Authenticated Users!)
export function PlannerPage() {
  const [params] = useSearchParams();
  const { isAuthenticated } = useAuth();
  const { pushToast } = useToast();
  const queryClient = useQueryClient();

  const [editingPlanId, setEditingPlanId] = useState<number | null>(null);
  const [title, setTitle] = useState('Nashik–Trimbakeshwar Preparation Plan');
  const [destinationName, setDestinationName] = useState(
    params.get('destination') || 'Ramkund & Godavari Ghat Corridor (Panchavati)'
  );
  const [destinationId, setDestinationId] = useState<number | null>(
    params.get('destinationId') ? Number(params.get('destinationId')) : null
  );
  const [arrivalDate, setArrivalDate] = useState('2027-08-14');
  const [departureDate, setDepartureDate] = useState('2027-08-17');
  const [travelMode, setTravelMode] = useState<TravelMode>('FAMILY');
  const [travelerCount, setTravelerCount] = useState(4);
  const [elderlyOrAccessibilityNeeds, setElderly] = useState(false);
  const [travelingWithChildren, setChildren] = useState(false);
  const [accommodationPlan, setAccommodationPlan] = useState('');
  const [transportPlan, setTransportPlan] = useState('');
  const [preferencesNotes, setPreferencesNotes] = useState('');
  const [syncChecklistItems, setSyncChecklistItems] = useState(true);

  const [preview, setPreview] = useState<GeneratedPlanGuidance | null>(null);
  const [planToDelete, setPlanToDelete] = useState<UserPlan | null>(null);

  const { data: destinations } = useQuery({
    queryKey: ['plannerDestinations'],
    queryFn: () => apiRequest<PagedResponse<Destination>>('/destinations?size=20'),
  });

  const { data: savedPlans } = useQuery({
    queryKey: ['myPlans'],
    queryFn: () => apiRequest<UserPlan[]>('/plans'),
    enabled: isAuthenticated,
  });

  const payload = {
    title,
    destinationId,
    destinationName,
    arrivalDate,
    departureDate,
    travelMode,
    travelerCount,
    elderlyOrAccessibilityNeeds,
    travelingWithChildren,
    preferredLanguage: 'en' as const,
    accommodationPlan,
    transportPlan,
    preferencesNotes,
    syncChecklistItems,
  };

  const handlePreview = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<GeneratedPlanGuidance>('/plans/preview', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setPreview(res);
      pushToast('info', 'Generated preparation checklist preview.');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Check dates and inputs.');
    }
  };

  const handleSaveToAccount = async () => {
    try {
      if (editingPlanId) {
        const updated = await apiRequest<UserPlan>(`/plans/${editingPlanId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setPreview(updated.guidance);
        pushToast('success', 'Saved plan updated.');
      } else {
        const created = await apiRequest<UserPlan>('/plans', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setPreview(created.guidance);
        pushToast('success', 'Plan saved to your account!');
      }
      setEditingPlanId(null);
      queryClient.invalidateQueries({ queryKey: ['myPlans'] });
      queryClient.invalidateQueries({ queryKey: ['myChecklist'] });
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Unable to save plan.');
    }
  };

  return (
    <div className="ys-container py-10 space-y-8">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-saffron-700">
          Deterministic Preparation Engine — Free, No AI Key Required
        </span>
        <h1 className="mt-1 text-3xl font-extrabold text-navy-900">
          Personalized Pilgrimage Planner
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-600">
          Configure your destination, dates, and group composition to generate a practical preparation checklist and save it directly to your account.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <form onSubmit={handlePreview} className="ys-card space-y-4 p-6 lg:col-span-6">
          <h2 className="text-lg font-bold text-navy-900">
            {editingPlanId ? 'Edit Saved Plan' : 'Trip Details'}
          </h2>
          <div>
            <label htmlFor="pl-title" className="ys-label">Plan Title *</label>
            <input
              id="pl-title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="ys-input"
            />
          </div>

          <div>
            <label htmlFor="pl-dest" className="ys-label">Select Destination *</label>
            <select
              id="pl-dest"
              value={destinationName}
              onChange={(e) => {
                const selectedName = e.target.value;
                setDestinationName(selectedName);
                const match = destinations?.content.find((d) => d.name === selectedName);
                setDestinationId(match ? match.id : null);
              }}
              className="ys-input"
            >
              {destinations?.content.map((d) => (
                <option key={d.id} value={d.name}>
                  {d.name} ({d.city})
                </option>
              ))}
              <option value="Custom Pilgrimage Destination">Custom Pilgrimage Destination</option>
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pl-arr" className="ys-label">Planned Arrival Date *</label>
              <input
                id="pl-arr"
                type="date"
                required
                value={arrivalDate}
                onChange={(e) => setArrivalDate(e.target.value)}
                className="ys-input"
              />
            </div>
            <div>
              <label htmlFor="pl-dep" className="ys-label">Planned Departure Date *</label>
              <input
                id="pl-dep"
                type="date"
                required
                value={departureDate}
                onChange={(e) => setDepartureDate(e.target.value)}
                className="ys-input"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pl-mode" className="ys-label">Traveling Mode</label>
              <select
                id="pl-mode"
                value={travelMode}
                onChange={(e) => setTravelMode(e.target.value as TravelMode)}
                className="ys-input"
              >
                <option value="INDIVIDUAL">Individual Pilgrim</option>
                <option value="FAMILY">Family Group</option>
                <option value="GROUP">Larger Pilgrimage Group</option>
              </select>
            </div>
            <div>
              <label htmlFor="pl-count" className="ys-label">Total Travelers</label>
              <input
                id="pl-count"
                type="number"
                min={1}
                max={200}
                value={travelerCount}
                onChange={(e) => setTravelerCount(Number(e.target.value))}
                className="ys-input"
              />
            </div>
          </div>

          <div className="space-y-2 rounded-xl bg-sand-50 p-3.5 text-xs text-slate-700">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={elderlyOrAccessibilityNeeds}
                onChange={(e) => setElderly(e.target.checked)}
                className="rounded border-slate-300 text-saffron-600"
              />
              Include senior citizen / mobility accessibility preparation items
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={travelingWithChildren}
                onChange={(e) => setChildren(e.target.checked)}
                className="rounded border-slate-300 text-saffron-600"
              />
              Include preparation items for accompanying children
            </label>
            {isAuthenticated && (
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={syncChecklistItems}
                  onChange={(e) => setSyncChecklistItems(e.target.checked)}
                  className="rounded border-slate-300 text-saffron-600"
                />
                Also copy suggested items into my Personal Travel Checklist when saving
              </label>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pl-trans" className="ys-label">Transport Notes (Optional)</label>
              <input
                id="pl-trans"
                value={transportPlan}
                onChange={(e) => setTransportPlan(e.target.value)}
                placeholder="e.g., Express train to Nashik Road"
                className="ys-input"
              />
            </div>
            <div>
              <label htmlFor="pl-stay" className="ys-label">Accommodation Notes (Optional)</label>
              <input
                id="pl-stay"
                value={accommodationPlan}
                onChange={(e) => setAccommodationPlan(e.target.value)}
                placeholder="e.g., Booked stay near Cidco / Panchavati"
                className="ys-input"
              />
            </div>
          </div>

          <div>
            <label htmlFor="pl-notes" className="ys-label">Personal Preparation Notes</label>
            <textarea
              id="pl-notes"
              rows={2}
              value={preferencesNotes}
              onChange={(e) => setPreferencesNotes(e.target.value)}
              className="ys-input"
              placeholder="Morning darshan preference, dietary notes, group coordination reminders..."
            />
          </div>

          <div className="flex flex-wrap gap-2.5 pt-2">
            <button type="submit" className="ys-btn-secondary">
              <Sparkles className="h-4 w-4 text-saffron-600" />
              Generate Suggested Plan
            </button>
            {isAuthenticated ? (
              <button type="button" onClick={handleSaveToAccount} className="ys-btn-primary">
                {editingPlanId ? 'Update Saved Plan' : 'Save Plan to Account'}
              </button>
            ) : (
              <Link to="/login" className="ys-btn-primary">
                Sign In to Save Plan
              </Link>
            )}
          </div>
        </form>

        {/* Generated Plan Output & Saved Plans List */}
        <div className="space-y-6 lg:col-span-6">
          {preview ? (
            <div className="ys-card space-y-5 p-6">
              <div className="border-b border-sand-200 pb-3">
                <span className="text-xs font-bold uppercase text-emerald-700">
                  {preview.durationDays}-Day Preparation Plan Ready
                </span>
                <h2 className="text-xl font-bold text-navy-900">Recommended Preparation Steps</h2>
              </div>
              <ul className="space-y-2 text-sm text-slate-700">
                {preview.keyPreparationTips.map((tip, i) => (
                  <li key={i} className="flex gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-saffron-600" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
              <div>
                <h3 className="text-sm font-bold text-navy-900">Suggested Checklist Items</h3>
                <div className="mt-2.5 space-y-2">
                  {preview.suggestedItems.map((item, i) => (
                    <div key={i} className="rounded-lg border border-sand-200 bg-sand-50/70 p-3 text-xs">
                      <span className="font-bold text-saffron-700">
                        {CHECKLIST_CATEGORY_LABELS[item.category]}
                      </span>
                      <p className="mt-0.5 font-semibold text-navy-900">{item.title}</p>
                      <p className="text-slate-500">{item.rationale}</p>
                    </div>
                  ))}
                </div>
              </div>
              <p className="rounded-lg bg-slate-50 p-3 text-[11px] text-slate-500">
                {preview.disclaimer}
              </p>
            </div>
          ) : (
            <EmptyStateCard
              title="Preview your tailored preparation checklist"
              description="Click 'Generate Suggested Plan' to see recommended documents, health buffers, and meeting arrangements."
            />
          )}

          {isAuthenticated && savedPlans && savedPlans.length > 0 && (
            <section className="ys-card p-6">
              <h2 className="text-base font-bold text-navy-900">Your Saved Plans</h2>
              <div className="mt-3 space-y-3">
                {savedPlans.map((sp) => (
                  <div key={sp.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-sand-200 p-3.5 text-xs">
                    <div>
                      <p className="font-bold text-sm text-navy-900">{sp.title}</p>
                      <p className="text-slate-600">
                        {sp.destinationName} • {sp.arrivalDate} → {sp.departureDate}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPlanId(sp.id);
                          setTitle(sp.title);
                          setDestinationName(sp.destinationName);
                          setDestinationId(sp.destinationId);
                          setArrivalDate(sp.arrivalDate);
                          setDepartureDate(sp.departureDate);
                          setTravelMode(sp.travelMode);
                          setTravelerCount(sp.travelerCount);
                          setElderly(sp.elderlyOrAccessibilityNeeds);
                          setChildren(sp.travelingWithChildren);
                          setPreview(sp.guidance);
                        }}
                        className="ys-btn-secondary !px-2.5 !py-1 !text-xs"
                      >
                        Load / Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setPlanToDelete(sp)}
                        className="ys-btn-danger !px-2.5 !py-1 !text-xs"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(planToDelete)}
        title="Delete saved pilgrimage plan?"
        description={`Remove "${planToDelete?.title}" permanently from your saved plans?`}
        confirmLabel="Delete Plan"
        onConfirm={async () => {
          if (planToDelete) {
            await apiRequest(`/plans/${planToDelete.id}`, { method: 'DELETE' });
            queryClient.invalidateQueries({ queryKey: ['myPlans'] });
            pushToast('info', 'Saved plan deleted.');
            setPlanToDelete(null);
          }
        }}
        onCancel={() => setPlanToDelete(null)}
      />
    </div>
  );
}

// 24. PERSONAL TRAVEL CHECKLIST PAGE (Persists to PostgreSQL + Offline Read Snapshot)
export function PersonalChecklistPage() {
  const { user } = useAuth();
  const { pushToast } = useToast();
  const queryClient = useQueryClient();

  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<ChecklistCategory>('DOCUMENTS');
  const [newNotes, setNewNotes] = useState('');
  const [newDueDate, setNewDueDate] = useState('');
  const [editingItem, setEditingItem] = useState<ChecklistItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ChecklistItem | null>(null);

  const { data: serverItems, isLoading, error } = useQuery({
    queryKey: ['myChecklist'],
    queryFn: () => apiRequest<ChecklistItem[]>('/checklist'),
  });

  useEffect(() => {
    if (user && serverItems) {
      saveOfflineChecklistSnapshot(user.id, serverItems);
    }
  }, [user, serverItems]);

  const offlineFallback = error && user ? loadOfflineChecklistSnapshot(user.id) : null;
  const items = serverItems ?? offlineFallback?.items ?? [];

  const filtered = categoryFilter ? items.filter((i) => i.category === categoryFilter) : items;
  const completedCount = items.filter((i) => i.completed).length;
  const pct = items.length ? Math.round((completedCount / items.length) * 100) : 0;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    try {
      await apiRequest('/checklist', {
        method: 'POST',
        body: JSON.stringify({
          category: newCategory,
          title: newTitle.trim(),
          notes: newNotes.trim() || null,
          dueDate: newDueDate || null,
          completed: false,
        }),
      });
      setNewTitle('');
      setNewNotes('');
      setNewDueDate('');
      queryClient.invalidateQueries({ queryKey: ['myChecklist'] });
      pushToast('success', 'Checklist item added.');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Unable to save item.');
    }
  };

  const toggleItem = async (item: ChecklistItem) => {
    try {
      await apiRequest(`/checklist/${item.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          category: item.category,
          title: item.title,
          notes: item.notes,
          dueDate: item.dueDate,
          completed: !item.completed,
        }),
      });
      queryClient.invalidateQueries({ queryKey: ['myChecklist'] });
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Connection required to update completion.');
    }
  };

  if (isLoading) return <LoadingState />;

  return (
    <div className="ys-container max-w-4xl py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-navy-900">Personal Travel Checklist</h1>
          <p className="text-sm text-slate-600">
            Track documents, medicines, clothing, transit details, and group meeting arrangements.
          </p>
        </div>
        <button
          type="button"
          onClick={async () => {
            await apiRequest('/checklist/starter-template', { method: 'POST' });
            queryClient.invalidateQueries({ queryKey: ['myChecklist'] });
            pushToast('success', 'Starter preparation template loaded.');
          }}
          className="ys-btn-secondary !py-2 !text-xs"
        >
          Load Default Preparation Template
        </button>
      </div>

      {offlineFallback && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
          Showing your last offline-cached checklist snapshot from{' '}
          {new Date(offlineFallback.savedAt).toLocaleString()}. Reconnect to save edits.
        </div>
      )}

      {/* Progress Bar */}
      <div className="ys-card p-5">
        <div className="flex items-center justify-between text-sm font-semibold text-navy-900">
          <span>Preparation Progress</span>
          <span>
            {completedCount} of {items.length} completed ({pct}%)
          </span>
        </div>
        <div className="mt-2.5 h-3 w-full overflow-hidden rounded-full bg-sand-200">
          <div className="h-full bg-emerald-600 transition-all" style={{ width: `${pct}%` }} />
        </div>
      </div>

      {/* Add Item Form */}
      <form onSubmit={handleAdd} className="ys-card p-5 space-y-3">
        <h2 className="text-sm font-bold text-navy-900">Add Checklist Item</h2>
        <div className="grid gap-3 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <input
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g., Pack power bank & charging cable"
              aria-label="Checklist item title"
              className="ys-input"
            />
          </div>
          <div className="sm:col-span-4">
            <select
              value={newCategory}
              aria-label="Checklist category"
              onChange={(e) => setNewCategory(e.target.value as ChecklistCategory)}
              className="ys-input"
            >
              {(Object.keys(CHECKLIST_CATEGORY_LABELS) as ChecklistCategory[]).map((c) => (
                <option key={c} value={c}>
                  {CHECKLIST_CATEGORY_LABELS[c]}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-3">
            <input
              type="date"
              value={newDueDate}
              aria-label="Optional due date"
              onChange={(e) => setNewDueDate(e.target.value)}
              className="ys-input"
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <input
            value={newNotes}
            onChange={(e) => setNewNotes(e.target.value)}
            placeholder="Optional note (e.g., keep inside waterproof pouch)"
            className="ys-input flex-1"
          />
          <button type="submit" className="ys-btn-primary">
            <Plus className="h-4 w-4" /> Add Item
          </button>
        </div>
      </form>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setCategoryFilter('')}
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            !categoryFilter ? 'bg-navy-900 text-white' : 'bg-white border border-sand-300 text-slate-700'
          }`}
        >
          All ({items.length})
        </button>
        {(Object.keys(CHECKLIST_CATEGORY_LABELS) as ChecklistCategory[]).map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategoryFilter(c)}
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              categoryFilter === c ? 'bg-navy-900 text-white' : 'bg-white border border-sand-300 text-slate-700'
            }`}
          >
            {CHECKLIST_CATEGORY_LABELS[c]}
          </button>
        ))}
      </div>

      {/* Checklist List */}
      {filtered.length === 0 ? (
        <EmptyStateCard
          title="Your checklist is empty"
          description="Load the starter preparation template or add your own custom items above."
        />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((item) => (
            <div key={item.id} className="ys-card flex items-start justify-between gap-3 p-4">
              <label className="flex flex-1 cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={item.completed}
                  onChange={() => toggleItem(item)}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-emerald-600"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-sm font-semibold ${
                        item.completed ? 'line-through text-slate-400' : 'text-navy-900'
                      }`}
                    >
                      {item.title}
                    </span>
                    <span className="rounded bg-sand-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                      {CHECKLIST_CATEGORY_LABELS[item.category]}
                    </span>
                    {item.sampleContent && (
                      <span className="rounded bg-amber-50 px-2 py-0.5 text-[10px] text-amber-800">
                        Sample template
                      </span>
                    )}
                  </div>
                  {item.notes && <p className="mt-0.5 text-xs text-slate-500">{item.notes}</p>}
                  {item.dueDate && (
                    <p className="mt-0.5 text-[11px] font-medium text-saffron-700">
                      Target date: {item.dueDate}
                    </p>
                  )}
                </div>
              </label>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setEditingItem(item)}
                  className="rounded px-2 py-1 text-xs font-medium text-slate-600 hover:bg-sand-100"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(item)}
                  aria-label={`Delete ${item.title}`}
                  className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit Modal */}
      {editingItem && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiRequest(`/checklist/${editingItem.id}`, {
                method: 'PUT',
                body: JSON.stringify({
                  category: editingItem.category,
                  title: editingItem.title,
                  notes: editingItem.notes,
                  dueDate: editingItem.dueDate,
                  completed: editingItem.completed,
                }),
              });
              setEditingItem(null);
              queryClient.invalidateQueries({ queryKey: ['myChecklist'] });
              pushToast('success', 'Checklist item updated.');
            }}
            className="ys-card w-full max-w-md space-y-4 p-6"
          >
            <h3 className="text-lg font-bold text-navy-900">Edit Checklist Item</h3>
            <input
              required
              value={editingItem.title}
              onChange={(e) => setEditingItem({ ...editingItem, title: e.target.value })}
              className="ys-input"
            />
            <textarea
              rows={2}
              value={editingItem.notes || ''}
              onChange={(e) => setEditingItem({ ...editingItem, notes: e.target.value })}
              className="ys-input"
              placeholder="Notes"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingItem(null)} className="ys-btn-secondary">
                Cancel
              </button>
              <button type="submit" className="ys-btn-primary">
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete checklist item?"
        description={`Remove "${deleteTarget?.title}" from your checklist?`}
        confirmLabel="Delete"
        onConfirm={async () => {
          if (deleteTarget) {
            await apiRequest(`/checklist/${deleteTarget.id}`, { method: 'DELETE' });
            queryClient.invalidateQueries({ queryKey: ['myChecklist'] });
            setDeleteTarget(null);
            pushToast('info', 'Item deleted.');
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
