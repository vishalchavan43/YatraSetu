import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Archive,
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  ExternalLink,
  Plus,
  RefreshCw,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useToast } from '../context/ToastContext';
import { GroupSubNav } from '../components/layout/AppShell';
import { ConfirmDialog, EmptyStateCard, LoadingState } from '../components/ui/CommonUI';
import { useGroupDetail } from './GroupMemberPages';
import { CHECKLIST_CATEGORY_LABELS } from '../lib/constants';
import {
  ChecklistCategory,
  GroupInvitation,
  GroupSummary,
  GroupTask,
  ItineraryItem,
  JoinRequestItem,
  MeetingPoint,
  Participant,
} from '../types/api';

// 31. ORGANIZER DASHBOARD PAGE
export function OrganizerDashboardPage() {
  const { data: groups, isLoading } = useQuery({
    queryKey: ['organizerGroups'],
    queryFn: () => apiRequest<GroupSummary[]>('/organizer/groups'),
  });

  if (isLoading) return <LoadingState />;

  return (
    <div className="ys-container py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-saffron-700">
            Group Organizer Console
          </span>
          <h1 className="mt-0.5 text-3xl font-extrabold text-navy-900">Organizer Dashboard</h1>
          <p className="text-sm text-slate-600">
            Manage itineraries, invitations, participant roles, group tasks, and privacy-safe summary links.
          </p>
        </div>
        <Link to="/groups/new" className="ys-btn-primary">
          <Plus className="h-4 w-4" /> Create New Group
        </Link>
      </div>

      {!groups || groups.length === 0 ? (
        <EmptyStateCard
          title="You are not organizing any groups yet"
          description="Create a pilgrimage group to unlock invitation management, schedule ordering, and task assignment."
          action={
            <Link to="/groups/new" className="ys-btn-primary">
              Create Your First Group
            </Link>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {groups.map((g) => (
            <div key={g.id} className="ys-card p-6 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="rounded bg-sand-100 px-2 py-0.5 text-xs font-bold text-navy-900">
                    {g.status} • {g.myRole}
                  </span>
                  <h2 className="mt-2 text-xl font-bold text-navy-900">{g.name}</h2>
                  <p className="text-xs text-slate-600">
                    {g.destinationLabel} • {g.arrivalDate} → {g.departureDate} • {g.totalHeadcount}/{g.maxMembers} travelers
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 pt-2 border-t border-sand-100">
                <Link to={`/organizer/groups/${g.id}/itinerary`} className="ys-btn-primary !py-1.5 !text-xs">
                  Itinerary
                </Link>
                <Link to={`/organizer/groups/${g.id}/invitations`} className="ys-btn-secondary !py-1.5 !text-xs">
                  Invites & Requests
                </Link>
                <Link to={`/organizer/groups/${g.id}/participants`} className="ys-btn-secondary !py-1.5 !text-xs">
                  Participants
                </Link>
                <Link to={`/organizer/groups/${g.id}/tasks`} className="ys-btn-secondary !py-1.5 !text-xs">
                  Tasks
                </Link>
                <Link to={`/organizer/groups/${g.id}/settings`} className="ys-btn-secondary !py-1.5 !text-xs">
                  Settings & Landmarks
                </Link>
                <Link to={`/organizer/groups/${g.id}/share`} className="ys-btn-secondary !py-1.5 !text-xs">
                  Share Link
                </Link>
                <Link to={`/organizer/groups/${g.id}/archive`} className="ys-btn-secondary !py-1.5 !text-xs">
                  Archive
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// 32. ORGANIZER CREATE / EDIT / REORDER ITINERARY PAGE
export function OrganizerItineraryPage() {
  const { groupId } = useParams<{ groupId: string }>();
  const { data: group, isLoading: gLoading } = useGroupDetail(groupId);
  const { pushToast } = useToast();
  const queryClient = useQueryClient();

  const [editingId, setEditingId] = useState<number | null>(null);
  const [activityDate, setActivityDate] = useState('2027-08-14');
  const [startTime, setStartTime] = useState('07:30');
  const [endTime, setEndTime] = useState('09:30');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [locationName, setLocationName] = useState('');
  const [preparationNotes, setPreparationNotes] = useState('');

  const { data: items, isLoading } = useQuery({
    queryKey: ['groupItinerary', groupId],
    queryFn: () => apiRequest<ItineraryItem[]>(`/groups/${groupId}/itinerary`),
    enabled: Boolean(groupId),
  });

  useEffect(() => {
    if (group && !editingId) {
      setActivityDate(group.arrivalDate);
    }
  }, [group, editingId]);

  if (gLoading || isLoading || !group) return <LoadingState />;

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setLocationName('');
    setPreparationNotes('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        activityDate,
        startTime: startTime ? `${startTime.slice(0, 5)}:00` : null,
        endTime: endTime ? `${endTime.slice(0, 5)}:00` : null,
        title,
        description: description || null,
        locationName: locationName || group.destinationLabel,
        destinationId: group.destinationId,
        latitude: null,
        longitude: null,
        preparationNotes: preparationNotes || null,
        sortOrder: items ? items.length : 0,
      };
      if (editingId) {
        await apiRequest(`/groups/${group.id}/itinerary/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        pushToast('success', 'Itinerary item updated.');
      } else {
        await apiRequest(`/groups/${group.id}/itinerary`, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        pushToast('success', 'Itinerary item added.');
      }
      resetForm();
      queryClient.invalidateQueries({ queryKey: ['groupItinerary', groupId] });
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Unable to save schedule item.');
    }
  };

  const moveItem = async (index: number, direction: -1 | 1) => {
    if (!items) return;
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= items.length) return;
    const copy = [...items];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIdx, 0, moved);
    await apiRequest(`/groups/${group.id}/itinerary/reorder`, {
      method: 'PUT',
      body: JSON.stringify({ orderedItemIds: copy.map((i) => i.id) }),
    });
    queryClient.invalidateQueries({ queryKey: ['groupItinerary', groupId] });
    pushToast('info', 'Itinerary order saved.');
  };

  return (
    <div>
      <GroupSubNav group={group} />
      <div className="ys-container py-8 grid gap-8 lg:grid-cols-12">
        <form onSubmit={handleSave} className="ys-card space-y-3.5 p-6 lg:col-span-5 h-fit">
          <h1 className="text-lg font-bold text-navy-900">
            {editingId ? 'Edit Schedule Item' : 'Add Itinerary Item'}
          </h1>
          <div>
            <label htmlFor="it-date" className="ys-label">Activity Date *</label>
            <input
              id="it-date"
              type="date"
              required
              value={activityDate}
              onChange={(e) => setActivityDate(e.target.value)}
              className="ys-input"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="it-st" className="ys-label">Start Time</label>
              <input
                id="it-st"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="ys-input"
              />
            </div>
            <div>
              <label htmlFor="it-et" className="ys-label">End Time</label>
              <input
                id="it-et"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="ys-input"
              />
            </div>
          </div>
          <div>
            <label htmlFor="it-title" className="ys-label">Activity Title *</label>
            <input
              id="it-title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Morning Godavari Snan & Group Check-in"
              className="ys-input"
            />
          </div>
          <div>
            <label htmlFor="it-loc" className="ys-label">Location Name *</label>
            <input
              id="it-loc"
              required
              value={locationName}
              onChange={(e) => setLocationName(e.target.value)}
              placeholder="e.g., Ramkund / Tapovan Approach"
              className="ys-input"
            />
          </div>
          <div>
            <label htmlFor="it-desc" className="ys-label">Details & Notes</label>
            <textarea
              id="it-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="ys-input"
            />
          </div>
          <div>
            <label htmlFor="it-prep" className="ys-label">Preparation Note</label>
            <input
              id="it-prep"
              value={preparationNotes}
              onChange={(e) => setPreparationNotes(e.target.value)}
              placeholder="e.g., Carry drinking water & pocket contact card"
              className="ys-input"
            />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="ys-btn-primary">
              {editingId ? 'Save Changes' : 'Add to Itinerary'}
            </button>
            {editingId && (
              <button type="button" onClick={resetForm} className="ys-btn-secondary">
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="space-y-3 lg:col-span-7">
          <h2 className="text-lg font-bold text-navy-900">
            Group Itinerary ({items?.length ?? 0} entries)
          </h2>
          {!items || items.length === 0 ? (
            <EmptyStateCard
              title="No schedule items yet"
              description="Add arrival times, darshan plans, rest windows, and departure check-ins."
            />
          ) : (
            items.map((item, idx) => (
              <div key={item.id} className="ys-card flex items-start justify-between gap-3 p-4">
                <div>
                  <span className="text-xs font-bold text-saffron-700">
                    {item.activityDate} {item.startTime ? `• ${item.startTime.slice(0, 5)}` : ''}
                  </span>
                  <h3 className="text-base font-bold text-navy-900">{item.title}</h3>
                  <p className="text-xs text-slate-600">{item.locationName}</p>
                  {item.description && <p className="mt-1 text-xs text-slate-500">{item.description}</p>}
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    aria-label="Move up"
                    onClick={() => moveItem(idx, -1)}
                    className="rounded p-1.5 text-slate-500 hover:bg-sand-100"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Move down"
                    onClick={() => moveItem(idx, 1)}
                    className="rounded p-1.5 text-slate-500 hover:bg-sand-100"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(item.id);
                      setActivityDate(item.activityDate);
                      setStartTime(item.startTime ? item.startTime.slice(0, 5) : '');
                      setEndTime(item.endTime ? item.endTime.slice(0, 5) : '');
                      setTitle(item.title);
                      setLocationName(item.locationName || '');
                      setDescription(item.description || '');
                      setPreparationNotes(item.preparationNotes || '');
                    }}
                    className="rounded px-2 py-1 text-xs font-semibold text-navy-900 hover:bg-sand-100"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    aria-label="Delete item"
                    onClick={async () => {
                      await apiRequest(`/groups/${group.id}/itinerary/${item.id}`, {
                        method: 'DELETE',
                      });
                      queryClient.invalidateQueries({ queryKey: ['groupItinerary', groupId] });
                      pushToast('info', 'Itinerary item removed.');
                    }}
                    className="rounded p-1.5 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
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

// 33. ORGANIZER PARTICIPANT MANAGEMENT PAGE
export function OrganizerParticipantsPage() {
  const { groupId } = useParams<{ groupId: string }>();
  const { data: group, isLoading: gLoading } = useGroupDetail(groupId);
  const { pushToast } = useToast();
  const queryClient = useQueryClient();
  const [removeTarget, setRemoveTarget] = useState<Participant | null>(null);

  const { data: participants, isLoading } = useQuery({
    queryKey: ['groupParticipants', groupId],
    queryFn: () => apiRequest<Participant[]>(`/groups/${groupId}/participants`),
    enabled: Boolean(groupId),
  });

  if (gLoading || isLoading || !group) return <LoadingState />;

  return (
    <div>
      <GroupSubNav group={group} />
      <div className="ys-container py-8 space-y-5">
        <h1 className="text-2xl font-extrabold text-navy-900">
          Participant Roles & Roster ({participants?.length ?? 0})
        </h1>
        <div className="space-y-3">
          {participants?.map((p) => (
            <div key={p.membershipId} className="ys-card flex flex-wrap items-center justify-between gap-4 p-4">
              <div>
                <p className="font-bold text-navy-900">
                  {p.displayName}{' '}
                  <span className="ml-1 rounded bg-sand-100 px-2 py-0.5 text-xs font-semibold">
                    {p.role}
                  </span>
                </p>
                <p className="text-xs text-slate-600">
                  RSVP: {p.confirmationStatus} • Accompanying: +{p.accompanyingFamilyCount}
                  {p.sharedContactPhone ? ` • Phone: ${p.sharedContactPhone}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    const nextRole = p.role === 'ORGANIZER' ? 'PARTICIPANT' : 'ORGANIZER';
                    try {
                      await apiRequest(`/groups/${group.id}/participants/${p.userId}/role`, {
                        method: 'PUT',
                        body: JSON.stringify({ role: nextRole }),
                      });
                      queryClient.invalidateQueries({ queryKey: ['groupParticipants', groupId] });
                      pushToast('success', `${p.displayName} updated to ${nextRole}.`);
                    } catch (err) {
                      pushToast('error', err instanceof Error ? err.message : 'Role update failed.');
                    }
                  }}
                  className="ys-btn-secondary !py-1.5 !text-xs"
                >
                  {p.role === 'ORGANIZER' ? 'Set as Participant' : 'Promote to Organizer'}
                </button>
                {p.role !== 'ORGANIZER' && (
                  <button
                    type="button"
                    onClick={() => setRemoveTarget(p)}
                    className="ys-btn-danger !py-1.5 !text-xs"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(removeTarget)}
        title="Remove participant from group?"
        description={`Remove ${removeTarget?.displayName} from "${group.name}"?`}
        confirmLabel="Remove Member"
        onConfirm={async () => {
          if (removeTarget) {
            await apiRequest(`/groups/${group.id}/participants/${removeTarget.userId}`, {
              method: 'DELETE',
            });
            queryClient.invalidateQueries({ queryKey: ['groupParticipants', groupId] });
            setRemoveTarget(null);
            pushToast('info', 'Participant removed.');
          }
        }}
        onCancel={() => setRemoveTarget(null)}
      />
    </div>
  );
}

// 34. ORGANIZER INVITATIONS & JOIN REQUESTS PAGE
export function OrganizerInvitationsPage() {
  const { groupId } = useParams<{ groupId: string }>();
  const { data: group, isLoading: gLoading } = useGroupDetail(groupId);
  const { pushToast } = useToast();
  const queryClient = useQueryClient();

  const [label, setLabel] = useState('Family & Friends Invite');
  const [maxUses, setMaxUses] = useState(25);
  const [expiresInDays, setExpiresInDays] = useState(30);

  const { data: invitations } = useQuery({
    queryKey: ['groupInvitations', groupId],
    queryFn: () => apiRequest<GroupInvitation[]>(`/groups/${groupId}/invitations`),
    enabled: Boolean(groupId),
  });

  const { data: joinRequests } = useQuery({
    queryKey: ['groupJoinRequests', groupId],
    queryFn: () => apiRequest<JoinRequestItem[]>(`/groups/${groupId}/join-requests`),
    enabled: Boolean(groupId),
  });

  if (gLoading || !group) return <LoadingState />;

  return (
    <div>
      <GroupSubNav group={group} />
      <div className="ys-container py-8 grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiRequest(`/groups/${group.id}/invitations`, {
                method: 'POST',
                body: JSON.stringify({
                  label,
                  maxUses,
                  expiresInHours: expiresInDays * 24,
                }),
              });
              queryClient.invalidateQueries({ queryKey: ['groupInvitations', groupId] });
              pushToast('success', 'New invitation code & link generated.');
            }}
            className="ys-card space-y-4 p-6"
          >
            <h1 className="text-lg font-bold text-navy-900">Generate Group Invitation</h1>
            <div>
              <label htmlFor="inv-lbl" className="ys-label">Invite Label</label>
              <input
                id="inv-lbl"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                className="ys-input"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="inv-max" className="ys-label">Max Uses</label>
                <input
                  id="inv-max"
                  type="number"
                  min={1}
                  max={500}
                  value={maxUses}
                  onChange={(e) => setMaxUses(Number(e.target.value))}
                  className="ys-input"
                />
              </div>
              <div>
                <label htmlFor="inv-exp" className="ys-label">Expires in (Days)</label>
                <input
                  id="inv-exp"
                  type="number"
                  min={1}
                  max={365}
                  value={expiresInDays}
                  onChange={(e) => setExpiresInDays(Number(e.target.value))}
                  className="ys-input"
                />
              </div>
            </div>
            <button type="submit" className="ys-btn-primary">
              Generate Invite Code & Link
            </button>
          </form>

          <div className="space-y-3">
            <h2 className="text-base font-bold text-navy-900">Active & Past Invitations</h2>
            {invitations?.map((inv) => {
              const joinUrl = `${window.location.origin}/join/${inv.inviteCode}`;
              return (
                <div key={inv.id} className="ys-card p-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-base font-extrabold text-navy-900">
                      {inv.inviteCode}
                    </span>
                    <span className={!inv.revoked ? 'text-emerald-700 font-bold' : 'text-red-600 font-bold'}>
                      {!inv.revoked ? 'Active' : 'Revoked'}
                    </span>
                  </div>
                  <p className="text-slate-600">
                    {inv.label || 'Group Invite'} • Used {inv.useCount}/{inv.maxUses ?? '∞'}
                  </p>
                  {!inv.revoked && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(joinUrl);
                          pushToast('success', 'Join link copied to clipboard.');
                        }}
                        className="ys-btn-secondary !px-2.5 !py-1 !text-xs"
                      >
                        <Copy className="h-3.5 w-3.5" /> Copy Link
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiRequest(`/groups/${group.id}/invitations/${inv.id}/regenerate`, {
                            method: 'POST',
                          });
                          queryClient.invalidateQueries({ queryKey: ['groupInvitations', groupId] });
                          pushToast('info', 'Invite code rotated.');
                        }}
                        className="ys-btn-secondary !px-2.5 !py-1 !text-xs"
                      >
                        <RefreshCw className="h-3.5 w-3.5" /> Regenerate
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiRequest(`/groups/${group.id}/invitations/${inv.id}/revoke`, {
                            method: 'POST',
                          });
                          queryClient.invalidateQueries({ queryKey: ['groupInvitations', groupId] });
                          pushToast('info', 'Invitation revoked.');
                        }}
                        className="ys-btn-danger !px-2.5 !py-1 !text-xs"
                      >
                        Revoke
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Join Request Queue */}
        <div className="space-y-4 lg:col-span-6">
          <h2 className="text-lg font-bold text-navy-900">Join Requests Queue</h2>
          {!joinRequests || joinRequests.length === 0 ? (
            <EmptyStateCard
              title="No pending join requests"
              description="When approval mode is enabled on your group, incoming requests appear here."
            />
          ) : (
            joinRequests.map((req) => (
              <div key={req.id} className="ys-card p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-navy-900">{req.requesterDisplayName}</span>
                  <span className="font-semibold text-saffron-700">{req.status}</span>
                </div>
                <p className="text-slate-600">
                  Accompanying count: +{req.accompanyingFamilyCount}
                  {req.message ? ` • "${req.message}"` : ''}
                </p>
                {req.status === 'PENDING' && (
                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await apiRequest(`/groups/${group.id}/join-requests/${req.id}/review`, {
                          method: 'POST',
                          body: JSON.stringify({ approve: true, reviewNote: 'Welcome!' }),
                        });
                        queryClient.invalidateQueries({ queryKey: ['groupJoinRequests', groupId] });
                        queryClient.invalidateQueries({ queryKey: ['groupParticipants', groupId] });
                        pushToast('success', 'Member approved!');
                      }}
                      className="ys-btn-primary !px-3 !py-1.5 !text-xs"
                    >
                      <Check className="h-3.5 w-3.5" /> Approve
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiRequest(`/groups/${group.id}/join-requests/${req.id}/review`, {
                          method: 'POST',
                          body: JSON.stringify({ approve: false, reviewNote: 'Declined' }),
                        });
                        queryClient.invalidateQueries({ queryKey: ['groupJoinRequests', groupId] });
                        pushToast('info', 'Join request declined.');
                      }}
                      className="ys-btn-secondary !px-3 !py-1.5 !text-xs"
                    >
                      <X className="h-3.5 w-3.5" /> Reject
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

// 35. ORGANIZER GROUP CHECKLIST & TASK MANAGEMENT PAGE
export function OrganizerTasksPage() {
  const { groupId } = useParams<{ groupId: string }>();
  const { data: group, isLoading: gLoading } = useGroupDetail(groupId);
  const { pushToast } = useToast();
  const queryClient = useQueryClient();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ChecklistCategory>('MEETING_ARRANGEMENTS');
  const [assignedToUserId, setAssignedToUserId] = useState<string>('');
  const [dueDate, setDueDate] = useState('');

  const { data: tasks } = useQuery({
    queryKey: ['groupTasks', groupId],
    queryFn: () => apiRequest<GroupTask[]>(`/groups/${groupId}/tasks`),
    enabled: Boolean(groupId),
  });

  const { data: participants } = useQuery({
    queryKey: ['groupParticipants', groupId],
    queryFn: () => apiRequest<Participant[]>(`/groups/${groupId}/participants`),
    enabled: Boolean(groupId),
  });

  if (gLoading || !group) return <LoadingState />;

  return (
    <div>
      <GroupSubNav group={group} />
      <div className="ys-container py-8 grid gap-8 lg:grid-cols-12">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await apiRequest(`/groups/${group.id}/tasks`, {
              method: 'POST',
              body: JSON.stringify({
                title,
                description: description || null,
                category,
                assignedToUserId: assignedToUserId || null,
                dueDate: dueDate || null,
                completed: false,
              }),
            });
            setTitle('');
            setDescription('');
            queryClient.invalidateQueries({ queryKey: ['groupTasks', groupId] });
            pushToast('success', 'Shared group task added.');
          }}
          className="ys-card space-y-4 p-6 lg:col-span-5 h-fit"
        >
          <h1 className="text-lg font-bold text-navy-900">Assign Shared Group Task</h1>
          <div>
            <label htmlFor="gt-title" className="ys-label">Task Title *</label>
            <input
              id="gt-title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Carry first-aid & ORS packets for elders"
              className="ys-input"
            />
          </div>
          <div>
            <label htmlFor="gt-cat" className="ys-label">Category</label>
            <select
              id="gt-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as ChecklistCategory)}
              className="ys-input"
            >
              {(Object.keys(CHECKLIST_CATEGORY_LABELS) as ChecklistCategory[]).map((c) => (
                <option key={c} value={c}>
                  {CHECKLIST_CATEGORY_LABELS[c]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="gt-assign" className="ys-label">Assign To Participant (Optional)</label>
            <select
              id="gt-assign"
              value={assignedToUserId}
              onChange={(e) => setAssignedToUserId(e.target.value)}
              className="ys-input"
            >
              <option value="">All Members / Unassigned</option>
              {participants?.map((p) => (
                <option key={p.userId} value={p.userId}>
                  {p.displayName} ({p.role})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="gt-due" className="ys-label">Target Due Date</label>
            <input
              id="gt-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="ys-input"
            />
          </div>
          <div>
            <label htmlFor="gt-desc" className="ys-label">Notes</label>
            <textarea
              id="gt-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="ys-input"
            />
          </div>
          <button type="submit" className="ys-btn-primary">
            Add Group Task
          </button>
        </form>

        <div className="space-y-3 lg:col-span-7">
          <h2 className="text-lg font-bold text-navy-900">Group Tasks ({tasks?.length ?? 0})</h2>
          {tasks?.map((t) => (
            <div key={t.id} className="ys-card flex items-center justify-between gap-3 p-4">
              <div>
                <p className={`text-sm font-bold ${t.completed ? 'line-through text-slate-400' : 'text-navy-900'}`}>
                  {t.title}
                </p>
                <p className="text-xs text-slate-500">
                  {t.assignedToDisplayName ? `Assigned: ${t.assignedToDisplayName}` : 'General'} •{' '}
                  {CHECKLIST_CATEGORY_LABELS[t.category]}
                </p>
              </div>
              <button
                type="button"
                aria-label="Delete task"
                onClick={async () => {
                  await apiRequest(`/groups/${group.id}/tasks/${t.id}`, { method: 'DELETE' });
                  queryClient.invalidateQueries({ queryKey: ['groupTasks', groupId] });
                  pushToast('info', 'Task deleted.');
                }}
                className="rounded p-1.5 text-red-600 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// 36. ORGANIZER GROUP SETTINGS & MEETING LANDMARKS PAGE
export function OrganizerSettingsPage() {
  const { groupId } = useParams<{ groupId: string }>();
  const { data: group, isLoading } = useGroupDetail(groupId);
  const { pushToast } = useToast();
  const queryClient = useQueryClient();

  const [name, setName] = useState('');
  const [destinationLabel, setDestinationLabel] = useState('');
  const [arrivalDate, setArrivalDate] = useState('');
  const [departureDate, setDepartureDate] = useState('');
  const [maxMembers, setMaxMembers] = useState(25);
  const [joinApprovalRequired, setJoinApprovalRequired] = useState(false);
  const [travelNotes, setTravelNotes] = useState('');
  const [organizerContactPreference, setOrganizerContactPreference] = useState('');

  // Meeting Point form state
  const [mpName, setMpName] = useState('');
  const [mpAddress, setMpAddress] = useState('');
  const [mpInstructions, setMpInstructions] = useState('');
  const [mpFallback, setMpFallback] = useState(false);

  const { data: points } = useQuery({
    queryKey: ['groupMeetingPoints', groupId],
    queryFn: () => apiRequest<MeetingPoint[]>(`/groups/${groupId}/meeting-points`),
    enabled: Boolean(groupId),
  });

  useEffect(() => {
    if (group) {
      setName(group.name);
      setDestinationLabel(group.destinationLabel);
      setArrivalDate(group.arrivalDate);
      setDepartureDate(group.departureDate);
      setMaxMembers(group.maxMembers);
      setJoinApprovalRequired(group.joinApprovalRequired);
      setTravelNotes(group.travelNotes || '');
      setOrganizerContactPreference(group.organizerContactPreference || '');
    }
  }, [group]);

  if (isLoading || !group) return <LoadingState />;

  return (
    <div>
      <GroupSubNav group={group} />
      <div className="ys-container py-8 grid gap-8 lg:grid-cols-12">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await apiRequest(`/groups/${group.id}`, {
              method: 'PUT',
              body: JSON.stringify({
                name,
                description: group.description,
                destinationId: group.destinationId,
                destinationLabel,
                arrivalDate,
                departureDate,
                preferredLanguage: group.preferredLanguage || 'en',
                visibility: group.visibility || 'PRIVATE',
                joinApprovalRequired,
                organizerContactPreference: organizerContactPreference || null,
                travelNotes: travelNotes || null,
                maxMembers,
              }),
            });
            queryClient.invalidateQueries({ queryKey: ['group', groupId] });
            pushToast('success', 'Group settings updated.');
          }}
          className="ys-card space-y-4 p-6 lg:col-span-6"
        >
          <h1 className="text-lg font-bold text-navy-900">Group Settings</h1>
          <div>
            <label htmlFor="gs-name" className="ys-label">Group Name</label>
            <input id="gs-name" required value={name} onChange={(e) => setName(e.target.value)} className="ys-input" />
          </div>
          <div>
            <label htmlFor="gs-dest" className="ys-label">Destination Label</label>
            <input id="gs-dest" required value={destinationLabel} onChange={(e) => setDestinationLabel(e.target.value)} className="ys-input" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="gs-arr" className="ys-label">Arrival</label>
              <input id="gs-arr" type="date" required value={arrivalDate} onChange={(e) => setArrivalDate(e.target.value)} className="ys-input" />
            </div>
            <div>
              <label htmlFor="gs-dep" className="ys-label">Departure</label>
              <input id="gs-dep" type="date" required value={departureDate} onChange={(e) => setDepartureDate(e.target.value)} className="ys-input" />
            </div>
          </div>
          <div>
            <label htmlFor="gs-notes" className="ys-label">Shared Travel Notes</label>
            <textarea id="gs-notes" rows={2} value={travelNotes} onChange={(e) => setTravelNotes(e.target.value)} className="ys-input" />
          </div>
          <div>
            <label htmlFor="gs-emg" className="ys-label">Check-In & Separation Protocol</label>
            <textarea id="gs-emg" rows={2} value={organizerContactPreference} onChange={(e) => setOrganizerContactPreference(e.target.value)} className="ys-input" />
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={joinApprovalRequired}
              onChange={(e) => setJoinApprovalRequired(e.target.checked)}
              className="rounded border-slate-300 text-saffron-600"
            />
            Require manual approval on join requests
          </label>
          <button type="submit" className="ys-btn-primary">
            Save Group Settings
          </button>
        </form>

        {/* Manage Primary & Fallback Meeting Landmarks */}
        <div className="space-y-4 lg:col-span-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiRequest(`/groups/${group.id}/meeting-points`, {
                method: 'POST',
                body: JSON.stringify({
                  name: mpName,
                  description: null,
                  addressText: mpAddress || mpName,
                  latitude: null,
                  longitude: null,
                  meetingDate: null,
                  meetingTime: null,
                  instructions: mpInstructions || null,
                  fallbackPoint: mpFallback,
                }),
              });
              setMpName('');
              setMpAddress('');
              setMpInstructions('');
              queryClient.invalidateQueries({ queryKey: ['groupMeetingPoints', groupId] });
              pushToast('success', 'Meeting point saved.');
            }}
            className="ys-card space-y-3 p-6"
          >
            <h2 className="text-lg font-bold text-navy-900">Add Designated Meeting Point</h2>
            <input
              required
              value={mpName}
              onChange={(e) => setMpName(e.target.value)}
              placeholder="e.g., Panchavati Karanja Police Help Booth"
              aria-label="Meeting point name"
              className="ys-input"
            />
            <input
              required
              value={mpAddress}
              onChange={(e) => setMpAddress(e.target.value)}
              placeholder="Address / landmark search text for external map directions *"
              className="ys-input"
            />
            <textarea
              rows={2}
              value={mpInstructions}
              onChange={(e) => setMpInstructions(e.target.value)}
              placeholder="Instructions (e.g., Wait 20 minutes on the hour if phone signal drops)"
              className="ys-input"
            />
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={mpFallback}
                onChange={(e) => setMpFallback(e.target.checked)}
                className="rounded border-slate-300 text-saffron-600"
              />
              Mark as Outer Separation Fallback Landmark
            </label>
            <button type="submit" className="ys-btn-secondary">
              Add Meeting Point
            </button>
          </form>

          {points?.map((mp) => (
            <div key={mp.id} className="ys-card flex items-center justify-between gap-2 p-4 text-xs">
              <div>
                <p className="font-bold text-sm text-navy-900">
                  {mp.name} {mp.fallbackPoint ? '(Outer Fallback)' : '(Primary)'}
                </p>
                <p className="text-slate-600">{mp.addressText}</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await apiRequest(`/groups/${group.id}/meeting-points/${mp.id}`, {
                    method: 'DELETE',
                  });
                  queryClient.invalidateQueries({ queryKey: ['groupMeetingPoints', groupId] });
                  pushToast('info', 'Meeting point removed.');
                }}
                className="rounded p-1.5 text-red-600 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// 37. ORGANIZER SHAREABLE GROUP SUMMARY PAGE (Web Share API + Privacy Controls)
export function OrganizerShareSummaryPage() {
  const { groupId } = useParams<{ groupId: string }>();
  const { data: group, isLoading } = useGroupDetail(groupId);
  const { pushToast } = useToast();
  const queryClient = useQueryClient();

  if (isLoading || !group) return <LoadingState />;

  const publicUrl = group.shareSlug
    ? `${window.location.origin}/shared/groups/${group.shareSlug}`
    : '';

  const updateShare = async (shareEnabled: boolean, regenerateSlug = false) => {
    await apiRequest(`/groups/${group.id}/share`, {
      method: 'PUT',
      body: JSON.stringify({ shareEnabled, regenerateSlug }),
    });
    queryClient.invalidateQueries({ queryKey: ['group', groupId] });
    pushToast('success', shareEnabled ? 'Shareable summary active.' : 'Shareable link disabled.');
  };

  return (
    <div>
      <GroupSubNav group={group} />
      <div className="ys-container max-w-3xl py-8 space-y-6">
        <div className="ys-card p-6 space-y-4">
          <h1 className="text-2xl font-extrabold text-navy-900">
            Privacy-Protected Shareable Group Summary
          </h1>
          <p className="text-sm text-slate-600">
            Generate a read-only summary showing your group’s schedule, travel notes, and meeting landmarks so elders or family members at home can view the itinerary.{' '}
            <strong>Participant emails, phone numbers, and join codes are never exposed.</strong>
          </p>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => updateShare(!group.shareEnabled, false)}
              className={group.shareEnabled ? 'ys-btn-secondary' : 'ys-btn-primary'}
            >
              {group.shareEnabled ? 'Disable Public Share Link' : 'Enable Shareable Summary Link'}
            </button>
            {group.shareEnabled && (
              <button
                type="button"
                onClick={() => updateShare(true, true)}
                className="ys-btn-secondary"
              >
                <RefreshCw className="h-4 w-4" /> Rotate Link Slug
              </button>
            )}
          </div>

          {group.shareEnabled && publicUrl && (
            <div className="mt-4 rounded-xl border border-sand-200 bg-sand-50 p-4 space-y-3">
              <p className="text-xs font-mono break-all text-navy-900">{publicUrl}</p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(publicUrl);
                    pushToast('success', 'Summary link copied!');
                  }}
                  className="ys-btn-primary !py-1.5 !text-xs"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy Summary Link
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (navigator.share) {
                      await navigator.share({
                        title: `${group.name} — YatraSetu Summary`,
                        url: publicUrl,
                      });
                    } else {
                      navigator.clipboard?.writeText(publicUrl);
                      pushToast('info', 'Copied link for sharing.');
                    }
                  }}
                  className="ys-btn-secondary !py-1.5 !text-xs"
                >
                  <Share2 className="h-3.5 w-3.5" /> Share via Device Sheet
                </button>
                <Link
                  to={`/shared/groups/${group.shareSlug}`}
                  target="_blank"
                  className="ys-btn-secondary !py-1.5 !text-xs"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Preview Public Page
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// 38. ORGANIZER ARCHIVE / DELETE GROUP PAGE
export function OrganizerArchiveGroupPage() {
  const { groupId } = useParams<{ groupId: string }>();
  const { data: group, isLoading } = useGroupDetail(groupId);
  const { pushToast } = useToast();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (isLoading || !group) return <LoadingState />;

  return (
    <div>
      <GroupSubNav group={group} />
      <div className="ys-container max-w-3xl py-8 space-y-6">
        <div className="ys-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Archive className="h-5 w-5 text-saffron-600" />
            <h1 className="text-xl font-bold text-navy-900">Archive or Complete Group</h1>
          </div>
          <p className="text-sm text-slate-600">
            Archiving keeps past itineraries readable for members while closing new invitations. Current status:{' '}
            <strong>{group.status}</strong>.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={async () => {
                const nextStatus = group.status === 'ARCHIVED' ? 'ACTIVE' : 'ARCHIVED';
                await apiRequest(`/groups/${group.id}/status`, {
                  method: 'PUT',
                  body: JSON.stringify({ status: nextStatus }),
                });
                queryClient.invalidateQueries({ queryKey: ['group', groupId] });
                pushToast('success', `Group marked ${nextStatus}.`);
              }}
              className="ys-btn-primary"
            >
              {group.status === 'ARCHIVED' ? 'Restore to Active' : 'Archive Group'}
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-red-200 bg-white p-6 space-y-3">
          <h2 className="text-base font-bold text-red-700">Permanent Group Deletion</h2>
          <p className="text-xs text-slate-600">
            Permanently deletes this group, its schedule, meeting points, and invitation links.
          </p>
          <button type="button" onClick={() => setConfirmDelete(true)} className="ys-btn-danger">
            Permanently Delete Group
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Permanently delete pilgrimage group?"
        description={`Delete "${group.name}" and all associated schedule items permanently?`}
        confirmLabel="Delete Group"
        onConfirm={async () => {
          setConfirmDelete(false);
          await apiRequest(`/groups/${group.id}`, { method: 'DELETE' });
          queryClient.invalidateQueries({ queryKey: ['myGroups'] });
          queryClient.invalidateQueries({ queryKey: ['organizerGroups'] });
          pushToast('info', 'Group deleted.');
          navigate('/organizer');
        }}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
