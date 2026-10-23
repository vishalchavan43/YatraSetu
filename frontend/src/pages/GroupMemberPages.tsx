import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckSquare,
  Compass,
  LogOut,
  MapPin,
  Plus,
  Shield,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { GroupSubNav } from '../components/layout/AppShell';
import {
  ConfirmDialog,
  EmptyStateCard,
  ErrorAlert,
  LoadingState,
  LocationMapCard,
} from '../components/ui/CommonUI';
import {
  ConfirmationStatus,
  Destination,
  GroupSummary,
  GroupTask,
  ItineraryItem,
  JoinRequestItem,
  MeetingPoint,
  PagedResponse,
  Participant,
} from '../types/api';

export function useGroupDetail(groupId: string | undefined) {
  return useQuery({
    queryKey: ['group', groupId],
    queryFn: () => apiRequest<GroupSummary>(`/groups/${groupId}`),
    enabled: Boolean(groupId),
  });
}

// 25. MY GROUPS + JOIN BY CODE PAGE
export function MyGroupsPage() {
  const { pushToast } = useToast();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [inviteCode, setInviteCode] = useState('');
  const [accompanyingFamilyCount, setAccompanyingFamilyCount] = useState(0);
  const [message, setMessage] = useState('');
  const [joining, setJoining] = useState(false);

  const { data: groups, isLoading } = useQuery({
    queryKey: ['myGroups'],
    queryFn: () => apiRequest<GroupSummary[]>('/groups'),
  });

  const { data: myRequests } = useQuery({
    queryKey: ['myJoinRequests'],
    queryFn: () => apiRequest<JoinRequestItem[]>('/groups/my-join-requests'),
  });

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCode.trim()) return;
    setJoining(true);
    try {
      const res = await apiRequest<{
        outcome: 'JOINED_IMMEDIATELY' | 'REQUEST_PENDING';
        groupId: string;
        message: string;
      }>('/groups/join', {
        method: 'POST',
        body: JSON.stringify({
          codeOrToken: inviteCode.trim(),
          accompanyingFamilyCount,
          message: message.trim() || null,
        }),
      });
      queryClient.invalidateQueries({ queryKey: ['myGroups'] });
      queryClient.invalidateQueries({ queryKey: ['myJoinRequests'] });
      pushToast('success', res.message);
      setInviteCode('');
      setMessage('');
      if (res.outcome === 'JOINED_IMMEDIATELY') {
        navigate(`/groups/${res.groupId}`);
      }
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Unable to join with that code.');
    } finally {
      setJoining(false);
    }
  };

  if (isLoading) return <LoadingState />;

  return (
    <div className="ys-container py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-navy-900">My Pilgrimage Groups</h1>
          <p className="text-sm text-slate-600">
            Coordinate privately with family and trusted companions. Private groups are never publicly searchable.
          </p>
        </div>
        <div className="flex gap-2.5">
          <Link to="/organizer" className="ys-btn-secondary">
            Organizer Dashboard
          </Link>
          <Link to="/groups/new" className="ys-btn-primary">
            <Plus className="h-4 w-4" /> Create New Group
          </Link>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          {!groups || groups.length === 0 ? (
            <EmptyStateCard
              title="You have not joined any groups yet"
              description="Start a new family/pilgrim group or paste an invitation code on the right."
              action={
                <Link to="/groups/new" className="ys-btn-primary">
                  Create Your First Group
                </Link>
              }
            />
          ) : (
            groups.map((g) => {
              const isOrg = g.myRole === 'ORGANIZER';
              return (
                <div key={g.id} className="ys-card p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link
                      to={`/groups/${g.id}`}
                      className="text-lg font-bold text-navy-900 hover:text-saffron-700"
                    >
                      {g.name}
                    </Link>
                    <div className="flex gap-1.5">
                      <span className="rounded-full bg-sand-100 px-2.5 py-0.5 text-xs font-semibold text-navy-900">
                        {g.myRole}
                      </span>
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                        {g.status}
                      </span>
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    <strong>{g.destinationLabel}</strong> • {g.arrivalDate} to {g.departureDate} •{' '}
                    {g.memberCount} accounts ({g.totalHeadcount}/{g.maxMembers} total travelers)
                  </p>
                  {g.description && <p className="mt-2 text-sm text-slate-600">{g.description}</p>}
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link to={`/groups/${g.id}`} className="ys-btn-primary !py-1.5 !text-xs">
                      Open Group
                    </Link>
                    <Link to={`/groups/${g.id}/itinerary`} className="ys-btn-secondary !py-1.5 !text-xs">
                      Schedule
                    </Link>
                    <Link to={`/groups/${g.id}/meeting-points`} className="ys-btn-secondary !py-1.5 !text-xs">
                      Meeting Points
                    </Link>
                    {isOrg && (
                      <Link
                        to={`/organizer/groups/${g.id}/invitations`}
                        className="ys-btn-navy !py-1.5 !text-xs"
                      >
                        Invite Members
                      </Link>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Join Group by Invite Code + Pending Join Requests */}
        <aside className="space-y-6 lg:col-span-5">
          <form onSubmit={handleJoin} className="ys-card space-y-4 p-6">
            <h2 className="text-lg font-bold text-navy-900">Join a Group by Invite Code</h2>
            <p className="text-xs text-slate-600">
              Enter the short code or invitation token shared by your group organizer.
            </p>
            <div>
              <label htmlFor="jg-code" className="ys-label">Invitation Code or Token *</label>
              <input
                id="jg-code"
                required
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                placeholder="XXXX-XXXX"
                className="ys-input font-mono"
              />
            </div>
            <div>
              <label htmlFor="jg-acc" className="ys-label">
                Accompanying Family Count (Count only — no child PII collected)
              </label>
              <input
                id="jg-acc"
                type="number"
                min={0}
                max={25}
                value={accompanyingFamilyCount}
                onChange={(e) => setAccompanyingFamilyCount(Number(e.target.value))}
                className="ys-input"
              />
            </div>
            <div>
              <label htmlFor="jg-msg" className="ys-label">Optional Note for Organizer</label>
              <input
                id="jg-msg"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="e.g., Arriving on morning train from Mumbai"
                className="ys-input"
              />
            </div>
            <button type="submit" disabled={joining} className="ys-btn-primary w-full">
              {joining ? 'Joining...' : 'Join / Request Entry'}
            </button>
          </form>

          {myRequests && myRequests.length > 0 && (
            <section className="ys-card p-5 space-y-3">
              <h2 className="text-base font-bold text-navy-900">My Join Requests</h2>
              {myRequests.map((req) => (
                <div key={req.id} className="flex items-center justify-between gap-2 rounded-lg border border-sand-200 p-3 text-xs">
                  <div>
                    <p className="font-bold text-navy-900">{req.groupName}</p>
                    <p className="text-slate-500">Status: {req.status}</p>
                  </div>
                  {req.status === 'PENDING' && (
                    <button
                      type="button"
                      onClick={async () => {
                        await apiRequest(`/groups/my-join-requests/${req.id}`, {
                          method: 'DELETE',
                        });
                        queryClient.invalidateQueries({ queryKey: ['myJoinRequests'] });
                        pushToast('info', 'Join request cancelled.');
                      }}
                      className="ys-btn-secondary !px-2.5 !py-1 !text-xs"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              ))}
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}

// 25B. DIRECT JOIN INVITE LINK PAGE (/join/:inviteCode)
export function JoinGroupByLinkPage() {
  const { inviteCode } = useParams<{ inviteCode: string }>();
  const { isAuthenticated } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [accompanyingFamilyCount, setAccompanyingFamilyCount] = useState(0);
  const [message, setMessage] = useState('');

  if (!isAuthenticated) {
    return (
      <div className="ys-container max-w-md py-14">
        <div className="ys-card p-6 text-center space-y-4">
          <h1 className="text-xl font-bold text-navy-900">You’ve been invited to join a YatraSetu group</h1>
          <p className="text-sm text-slate-600">
            Sign in or create a free account to accept invitation code <code>{inviteCode}</code>.
          </p>
          <div className="flex justify-center gap-3">
            <Link to="/login" state={{ from: `/join/${inviteCode}` }} className="ys-btn-primary">
              Sign In
            </Link>
            <Link to="/register" className="ys-btn-secondary">
              Create Free Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="ys-container max-w-md py-14">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            const res = await apiRequest<{
              outcome: 'JOINED_IMMEDIATELY' | 'REQUEST_PENDING';
              groupId: string;
              message: string;
            }>('/groups/join', {
              method: 'POST',
              body: JSON.stringify({
                codeOrToken: inviteCode || '',
                accompanyingFamilyCount,
                message: message || null,
              }),
            });
            queryClient.invalidateQueries({ queryKey: ['myGroups'] });
            pushToast('success', res.message);
            navigate(res.outcome === 'JOINED_IMMEDIATELY' ? `/groups/${res.groupId}` : '/groups');
          } catch (err) {
            pushToast('error', err instanceof Error ? err.message : 'Invalid or expired invite.');
          }
        }}
        className="ys-card space-y-4 p-6"
      >
        <h1 className="text-xl font-bold text-navy-900">Accept Group Invitation</h1>
        <p className="text-xs text-slate-600">
          Invitation code: <strong className="font-mono">{inviteCode}</strong>
        </p>
        <div>
          <label htmlFor="jl-acc" className="ys-label">Accompanying Family Headcount</label>
          <input
            id="jl-acc"
            type="number"
            min={0}
            max={25}
            value={accompanyingFamilyCount}
            onChange={(e) => setAccompanyingFamilyCount(Number(e.target.value))}
            className="ys-input"
          />
        </div>
        <div>
          <label htmlFor="jl-msg" className="ys-label">Optional Note for Organizer</label>
          <input
            id="jl-msg"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="ys-input"
          />
        </div>
        <button type="submit" className="ys-btn-primary w-full">
          Confirm & Join Group
        </button>
      </form>
    </div>
  );
}

// 26. CREATE GROUP PAGE
export function CreateGroupPage() {
  const [params] = useSearchParams();
  const { refreshUser } = useAuth();
  const { pushToast } = useToast();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [destinationLabel, setDestinationLabel] = useState(
    params.get('destination') || 'Nashik Panchavati & Trimbakeshwar'
  );
  const [destinationId, setDestinationId] = useState<number | null>(
    params.get('destinationId') ? Number(params.get('destinationId')) : null
  );
  const [arrivalDate, setArrivalDate] = useState('2027-08-14');
  const [departureDate, setDepartureDate] = useState('2027-08-18');
  const [maxMembers, setMaxMembers] = useState(25);
  const [joinApprovalRequired, setJoinApprovalRequired] = useState(false);
  const [organizerContactPreference, setOrganizerContactPreference] = useState(
    'Fixed check-ins at 10:00 AM & 6:00 PM; dial 112 for emergencies'
  );
  const [travelNotes, setTravelNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { data: destinations } = useQuery({
    queryKey: ['groupFormDestinations'],
    queryFn: () => apiRequest<PagedResponse<Destination>>('/destinations?size=20'),
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const created = await apiRequest<GroupSummary>('/groups', {
        method: 'POST',
        body: JSON.stringify({
          name,
          description: description || null,
          destinationId,
          destinationLabel,
          arrivalDate,
          departureDate,
          preferredLanguage: 'en',
          visibility: 'PRIVATE',
          joinApprovalRequired,
          organizerContactPreference: organizerContactPreference || null,
          travelNotes: travelNotes || null,
          maxMembers,
        }),
      });
      await refreshUser();
      queryClient.invalidateQueries({ queryKey: ['myGroups'] });
      pushToast('success', `Group "${created.name}" created!`);
      navigate(`/groups/${created.id}`);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Could not create group.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="ys-container max-w-3xl py-10">
      <h1 className="text-3xl font-extrabold text-navy-900">Create a Private Pilgrimage Group</h1>
      <p className="mt-1 text-sm text-slate-600">
        Private by default — only people with an invitation link or code from you can join.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 ys-card space-y-4 p-6">
        <div>
          <label htmlFor="cg-name" className="ys-label">Group Name *</label>
          <input
            id="cg-name"
            required
            minLength={3}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Joshi Family Kumbh Yatra 2027"
            className="ys-input"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="cg-dest" className="ys-label">Primary Destination *</label>
            <input
              id="cg-dest"
              required
              list="dest-suggestions"
              value={destinationLabel}
              onChange={(e) => {
                setDestinationLabel(e.target.value);
                const found = destinations?.content.find((d) => d.name === e.target.value);
                setDestinationId(found ? found.id : null);
              }}
              className="ys-input"
            />
            <datalist id="dest-suggestions">
              {destinations?.content.map((d) => (
                <option key={d.id} value={d.name} />
              ))}
            </datalist>
          </div>
          <div>
            <label htmlFor="cg-cap" className="ys-label">Maximum Group Size</label>
            <input
              id="cg-cap"
              type="number"
              min={2}
              max={500}
              value={maxMembers}
              onChange={(e) => setMaxMembers(Number(e.target.value))}
              className="ys-input"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="cg-arr" className="ys-label">Arrival Date *</label>
            <input
              id="cg-arr"
              type="date"
              required
              value={arrivalDate}
              onChange={(e) => setArrivalDate(e.target.value)}
              className="ys-input"
            />
          </div>
          <div>
            <label htmlFor="cg-dep" className="ys-label">Departure Date *</label>
            <input
              id="cg-dep"
              type="date"
              required
              value={departureDate}
              onChange={(e) => setDepartureDate(e.target.value)}
              className="ys-input"
            />
          </div>
        </div>

        <div>
          <label htmlFor="cg-desc" className="ys-label">Group Purpose / Description</label>
          <textarea
            id="cg-desc"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief welcome summary for invited family members and companions"
            className="ys-input"
          />
        </div>

        <div>
          <label htmlFor="cg-notes" className="ys-label">Shared Travel & Stay Notes</label>
          <textarea
            id="cg-notes"
            rows={2}
            value={travelNotes}
            onChange={(e) => setTravelNotes(e.target.value)}
            placeholder="Train coach details, stay address, fixed check-in hours..."
            className="ys-input"
          />
        </div>

        <div>
          <label htmlFor="cg-pref" className="ys-label">Communication & Safety Preference</label>
          <input
            id="cg-pref"
            value={organizerContactPreference}
            onChange={(e) => setOrganizerContactPreference(e.target.value)}
            className="ys-input"
          />
        </div>

        <label className="flex items-center gap-2 text-xs text-slate-700">
          <input
            type="checkbox"
            checked={joinApprovalRequired}
            onChange={(e) => setJoinApprovalRequired(e.target.checked)}
            className="rounded border-slate-300 text-saffron-600"
          />
          Require organizer approval before invitees enter group
        </label>

        <div className="flex gap-3 pt-2">
          <button type="submit" disabled={submitting} className="ys-btn-primary">
            {submitting ? 'Creating Group...' : 'Create Group'}
          </button>
          <Link to="/groups" className="ys-btn-secondary">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}

// 27. GROUP DETAILS OVERVIEW PAGE
export function GroupOverviewPage() {
  const { groupId } = useParams<{ groupId: string }>();
  const { data: group, isLoading, error } = useGroupDetail(groupId);
  const { pushToast } = useToast();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [confirmationStatus, setConfirmationStatus] = useState<ConfirmationStatus>('CONFIRMED');
  const [accompanyingFamilyCount, setAccompanyingFamilyCount] = useState(0);
  const [emergencyContactShared, setEmergencyContactShared] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);

  const { data: itinerary } = useQuery({
    queryKey: ['groupItinerary', groupId],
    queryFn: () => apiRequest<ItineraryItem[]>(`/groups/${groupId}/itinerary`),
    enabled: Boolean(groupId),
  });

  const { data: meetingPoints } = useQuery({
    queryKey: ['groupMeetingPoints', groupId],
    queryFn: () => apiRequest<MeetingPoint[]>(`/groups/${groupId}/meeting-points`),
    enabled: Boolean(groupId),
  });

  useEffect(() => {
    if (group) {
      setConfirmationStatus(group.myConfirmationStatus);
      setAccompanyingFamilyCount(group.myAccompanyingFamilyCount);
    }
  }, [group]);

  if (isLoading) return <LoadingState />;
  if (error || !group) {
    return (
      <div className="ys-container py-12">
        <ErrorAlert message={error ? (error as Error).message : 'Group not found or access denied.'} />
      </div>
    );
  }

  const isOrg = group.myRole === 'ORGANIZER';

  return (
    <div>
      <div className="border-b border-sand-200 bg-white">
        <div className="ys-container py-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-saffron-50 px-2.5 py-0.5 text-xs font-bold text-saffron-800">
                  {group.status}
                </span>
                <span className="text-xs font-medium text-slate-500">
                  Your Role: <strong>{group.myRole}</strong>
                </span>
              </div>
              <h1 className="mt-1.5 text-2xl font-extrabold text-navy-900 sm:text-3xl">
                {group.name}
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                <Compass className="mr-1 inline h-4 w-4 text-saffron-600" />
                <strong>{group.destinationLabel}</strong> • {group.arrivalDate} → {group.departureDate} •{' '}
                {group.totalHeadcount}/{group.maxMembers} travelers
              </p>
            </div>
            {isOrg && (
              <div className="flex flex-wrap gap-2">
                <Link
                  to={`/organizer/groups/${group.id}/invitations`}
                  className="ys-btn-primary !py-2 !text-xs"
                >
                  Invite / Approve Members
                </Link>
                <Link
                  to={`/organizer/groups/${group.id}/share`}
                  className="ys-btn-secondary !py-2 !text-xs"
                >
                  Share Summary
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      <GroupSubNav group={group} />

      <div className="ys-container py-8 grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <section className="ys-card p-6 space-y-3">
            <h2 className="text-lg font-bold text-navy-900">Group Briefing & Logistics</h2>
            {group.description && <p className="text-sm text-slate-700">{group.description}</p>}
            {group.travelNotes && (
              <div className="rounded-xl bg-sand-50 p-4 text-sm text-slate-700">
                <strong className="block text-xs uppercase text-slate-500">Travel & Stay Logistics</strong>
                {group.travelNotes}
              </div>
            )}
            {group.organizerContactPreference && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-950">
                <strong className="block text-xs uppercase text-amber-800">
                  Organizer Check-In & Safety Note
                </strong>
                {group.organizerContactPreference}
              </div>
            )}
          </section>

          <section className="ys-card p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-navy-900">Schedule Highlights</h2>
              <Link
                to={
                  isOrg
                    ? `/organizer/groups/${group.id}/itinerary`
                    : `/groups/${group.id}/itinerary`
                }
                className="text-xs font-semibold text-saffron-700 hover:underline"
              >
                {isOrg ? 'Manage Itinerary →' : 'Full Schedule →'}
              </Link>
            </div>
            {!itinerary || itinerary.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">No schedule items added yet.</p>
            ) : (
              <div className="mt-4 space-y-2.5">
                {itinerary.slice(0, 4).map((item) => (
                  <div key={item.id} className="rounded-lg border border-sand-200 p-3.5">
                    <span className="text-xs font-semibold text-saffron-700">
                      {item.activityDate} {item.startTime ? `• ${item.startTime.slice(0, 5)}` : ''}
                    </span>
                    <p className="text-sm font-bold text-navy-900">{item.title}</p>
                    <p className="text-xs text-slate-600">{item.locationName}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: My RSVP & Primary Meeting Points */}
        <aside className="space-y-6 lg:col-span-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiRequest(`/groups/${group.id}/my-membership`, {
                method: 'PUT',
                body: JSON.stringify({
                  confirmationStatus,
                  accompanyingFamilyCount,
                  emergencyContactShared,
                }),
              });
              queryClient.invalidateQueries({ queryKey: ['group', groupId] });
              queryClient.invalidateQueries({ queryKey: ['groupParticipants', groupId] });
              pushToast('success', 'Your attendance status updated.');
            }}
            className="ys-card space-y-3 p-5"
          >
            <h2 className="text-base font-bold text-navy-900">My Attendance Status</h2>
            <div>
              <label htmlFor="rsvp-sel" className="ys-label">RSVP</label>
              <select
                id="rsvp-sel"
                value={confirmationStatus}
                onChange={(e) => setConfirmationStatus(e.target.value as ConfirmationStatus)}
                className="ys-input"
              >
                <option value="CONFIRMED">Confirmed Going</option>
                <option value="TENTATIVE">Tentative</option>
                <option value="PENDING">Pending</option>
                <option value="DECLINED">Declined</option>
              </select>
            </div>
            <div>
              <label htmlFor="rsvp-acc" className="ys-label">Additional Accompanying Family Count</label>
              <input
                id="rsvp-acc"
                type="number"
                min={0}
                max={25}
                value={accompanyingFamilyCount}
                onChange={(e) => setAccompanyingFamilyCount(Number(e.target.value))}
                className="ys-input"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={emergencyContactShared}
                onChange={(e) => setEmergencyContactShared(e.target.checked)}
                className="rounded border-slate-300 text-saffron-600"
              />
              Share my optional phone & emergency note with organizers of this group
            </label>
            <button type="submit" className="ys-btn-primary w-full !py-2 !text-xs">
              Save Attendance
            </button>
          </form>

          <section className="ys-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-navy-900">Meeting Points</h2>
              <Link
                to={`/groups/${group.id}/meeting-points`}
                className="text-xs font-semibold text-saffron-700 hover:underline"
              >
                All →
              </Link>
            </div>
            {!meetingPoints || meetingPoints.length === 0 ? (
              <p className="text-xs text-slate-500">No meeting points configured yet.</p>
            ) : (
              meetingPoints.map((mp) => (
                <div key={mp.id} className="rounded-lg border border-sand-200 p-3 text-xs space-y-1">
                  <div className="font-bold text-navy-900">
                    {mp.name} {mp.fallbackPoint ? '(Fallback)' : ''}
                  </div>
                  <div className="text-slate-600">{mp.addressText}</div>
                </div>
              ))
            )}
          </section>

          <button
            type="button"
            onClick={() => setConfirmLeave(true)}
            className="ys-btn-secondary w-full !text-xs text-red-700"
          >
            <LogOut className="h-3.5 w-3.5" /> Leave Group
          </button>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmLeave}
        title="Leave this pilgrimage group?"
        description="You will lose access to this private group's itinerary and meeting points unless re-invited."
        confirmLabel="Leave Group"
        onConfirm={async () => {
          setConfirmLeave(false);
          try {
            await apiRequest(`/groups/${group.id}/leave`, { method: 'POST' });
            queryClient.invalidateQueries({ queryKey: ['myGroups'] });
            pushToast('info', 'You left the group.');
            navigate('/groups');
          } catch (err) {
            pushToast('error', err instanceof Error ? err.message : 'Unable to leave group.');
          }
        }}
        onCancel={() => setConfirmLeave(false)}
      />
    </div>
  );
}

// 28. GROUP PARTICIPANTS PAGE (Member View — Respects Privacy Consent)
export function GroupParticipantsPage() {
  const { groupId } = useParams<{ groupId: string }>();
  const { data: group, isLoading: gLoading } = useGroupDetail(groupId);
  const { data: participants, isLoading } = useQuery({
    queryKey: ['groupParticipants', groupId],
    queryFn: () => apiRequest<Participant[]>(`/groups/${groupId}/participants`),
    enabled: Boolean(groupId),
  });

  if (gLoading || isLoading || !group) return <LoadingState />;

  return (
    <div>
      <GroupSubNav group={group} />
      <div className="ys-container py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-navy-900">
              {group.name} — Participants ({participants?.length ?? 0})
            </h1>
            <p className="text-xs text-slate-600">
              <Shield className="mr-1 inline h-3.5 w-3.5 text-emerald-700" />
              Member email addresses are kept private. Optional emergency phone numbers appear only for organizers when consented by the participant.
            </p>
          </div>
          {group.myRole === 'ORGANIZER' && (
            <Link
              to={`/organizer/groups/${group.id}/participants`}
              className="ys-btn-primary !py-2 !text-xs"
            >
              Manage Roles & Removals →
            </Link>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {participants?.map((p) => (
            <div key={p.membershipId} className="ys-card p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-navy-900">{p.displayName}</span>
                <span className="rounded-full bg-sand-100 px-2.5 py-0.5 text-[11px] font-semibold text-navy-900">
                  {p.role}
                </span>
              </div>
              <p className="text-xs text-slate-600">
                RSVP: <strong>{p.confirmationStatus}</strong> • Accompanying: <strong>+{p.accompanyingFamilyCount}</strong>
              </p>
              {p.sharedContactPhone && (
                <p className="rounded bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-900">
                  Organizer Emergency Phone: {p.sharedContactPhone}
                </p>
              )}
              {p.sharedEmergencyNote && (
                <p className="text-xs text-amber-900">Note: {p.sharedEmergencyNote}</p>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// 29. GROUP ITINERARY PAGE (Chronological Schedule + Maps)
export function GroupItineraryPage() {
  const { groupId } = useParams<{ groupId: string }>();
  const { data: group, isLoading: gLoading } = useGroupDetail(groupId);
  const { data: items, isLoading } = useQuery({
    queryKey: ['groupItinerary', groupId],
    queryFn: () => apiRequest<ItineraryItem[]>(`/groups/${groupId}/itinerary`),
    enabled: Boolean(groupId),
  });

  if (gLoading || isLoading || !group) return <LoadingState />;

  return (
    <div>
      <GroupSubNav group={group} />
      <div className="ys-container py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-navy-900">{group.name} — Itinerary</h1>
            <p className="text-sm text-slate-600">
              Chronological schedule across {group.arrivalDate} to {group.departureDate}.
            </p>
          </div>
          {group.myRole === 'ORGANIZER' && (
            <Link
              to={`/organizer/groups/${group.id}/itinerary`}
              className="ys-btn-primary !py-2 !text-xs"
            >
              Add / Edit / Reorder Items →
            </Link>
          )}
        </div>

        {!items || items.length === 0 ? (
          <EmptyStateCard
            title="No schedule items published yet"
            description="Organizers can add arrival times, darshan plans, and rest buffers."
          />
        ) : (
          <div className="space-y-4">
            {items.map((item) => (
              <div key={item.id} className="ys-card p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded bg-saffron-50 px-2.5 py-1 text-xs font-bold text-saffron-800">
                    {item.activityDate}
                    {item.startTime ? ` • ${item.startTime.slice(0, 5)}` : ''}
                    {item.endTime ? ` – ${item.endTime.slice(0, 5)}` : ''}
                  </span>
                </div>
                <h2 className="text-lg font-bold text-navy-900">{item.title}</h2>
                {item.description && <p className="text-sm text-slate-700">{item.description}</p>}
                {item.preparationNotes && (
                  <p className="rounded-lg bg-sand-50 p-3 text-xs text-slate-600">
                    <strong>Note:</strong> {item.preparationNotes}
                  </p>
                )}
                {item.locationName && (
                  <LocationMapCard
                    name={item.locationName}
                    addressText={item.locationName}
                    latitude={item.latitude}
                    longitude={item.longitude}
                  />
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// 30. GROUP MEETING POINTS, TRAVEL NOTES & SHARED GROUP CHECKLIST PAGE
export function GroupMeetingPointsPage() {
  const { groupId } = useParams<{ groupId: string }>();
  const { pushToast } = useToast();
  const queryClient = useQueryClient();
  const { data: group, isLoading: gLoading } = useGroupDetail(groupId);

  const { data: points } = useQuery({
    queryKey: ['groupMeetingPoints', groupId],
    queryFn: () => apiRequest<MeetingPoint[]>(`/groups/${groupId}/meeting-points`),
    enabled: Boolean(groupId),
  });

  const { data: tasks } = useQuery({
    queryKey: ['groupTasks', groupId],
    queryFn: () => apiRequest<GroupTask[]>(`/groups/${groupId}/tasks`),
    enabled: Boolean(groupId),
  });

  if (gLoading || !group) return <LoadingState />;

  return (
    <div>
      <GroupSubNav group={group} />
      <div className="ys-container py-8 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-navy-900">
              Meeting Points, Fallback Landmarks & Shared Checklist
            </h1>
            <p className="text-sm text-slate-600">
              Save these meeting landmarks before entering high-density ghat zones. No live GPS tracking is used.
            </p>
          </div>
          {group.myRole === 'ORGANIZER' && (
            <div className="flex gap-2">
              <Link
                to={`/organizer/groups/${group.id}/settings`}
                className="ys-btn-secondary !py-2 !text-xs"
              >
                Edit Meeting Points
              </Link>
              <Link
                to={`/organizer/groups/${group.id}/tasks`}
                className="ys-btn-primary !py-2 !text-xs"
              >
                Manage Group Tasks
              </Link>
            </div>
          )}
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {!points || points.length === 0 ? (
            <div className="md:col-span-2">
              <EmptyStateCard
                title="No meeting points set yet"
                description="Organizers should configure both a primary meeting point and an outer fallback landmark."
              />
            </div>
          ) : (
            points.map((mp) => (
              <div key={mp.id} className="ys-card p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-base font-bold text-navy-900">
                    <MapPin className="h-4 w-4 text-saffron-600" />
                    {mp.name}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      mp.fallbackPoint
                        ? 'bg-amber-100 text-amber-900'
                        : 'bg-emerald-50 text-emerald-800'
                    }`}
                  >
                    {mp.fallbackPoint ? 'Outer Fallback Landmark' : 'Primary Check-In Point'}
                  </span>
                </div>
                {mp.description && <p className="text-xs text-slate-500">{mp.description}</p>}
                {mp.instructions && <p className="text-sm text-slate-700">{mp.instructions}</p>}
                <LocationMapCard
                  name={mp.name}
                  addressText={mp.addressText}
                  latitude={mp.latitude}
                  longitude={mp.longitude}
                  showEmbed={true}
                />
              </div>
            ))
          )}
        </div>

        {/* Shared Group Tasks Checklist */}
        <section className="ys-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold text-navy-900">
              <CheckSquare className="h-5 w-5 text-saffron-600" />
              Shared Group Preparation Tasks
            </h2>
          </div>
          {!tasks || tasks.length === 0 ? (
            <p className="text-sm text-slate-500">No shared group tasks assigned yet.</p>
          ) : (
            <div className="space-y-2.5">
              {tasks.map((task) => (
                <label
                  key={task.id}
                  className="flex cursor-pointer items-start justify-between gap-3 rounded-lg border border-sand-200 p-3.5"
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={task.completed}
                      onChange={async () => {
                        try {
                          await apiRequest(`/groups/${group.id}/tasks/${task.id}`, {
                            method: 'PUT',
                            body: JSON.stringify({
                              title: task.title,
                              description: task.description,
                              category: task.category,
                              assignedToUserId: task.assignedToUserId,
                              dueDate: task.dueDate,
                              completed: !task.completed,
                            }),
                          });
                          queryClient.invalidateQueries({ queryKey: ['groupTasks', groupId] });
                        } catch (err) {
                          pushToast(
                            'error',
                            err instanceof Error ? err.message : 'Only assigned member or organizer can update.'
                          );
                        }
                      }}
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-emerald-600"
                    />
                    <div>
                      <p
                        className={`text-sm font-semibold ${
                          task.completed ? 'line-through text-slate-400' : 'text-navy-900'
                        }`}
                      >
                        {task.title}
                      </p>
                      {task.description && (
                        <p className="text-xs text-slate-600">{task.description}</p>
                      )}
                      <p className="mt-1 text-[11px] text-slate-500">
                        {task.assignedToDisplayName
                          ? `Assigned to: ${task.assignedToDisplayName}`
                          : 'Shared group responsibility'}
                        {task.dueDate ? ` • Due ${task.dueDate}` : ''}
                      </p>
                    </div>
                  </div>
                </label>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
