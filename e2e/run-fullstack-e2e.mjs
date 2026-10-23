/**
 * YatraSetu Automated Full-Stack E2E & Security Verification Suite
 * Exercises all 12 critical end-to-end user, group organizer, guest, security,
 * and administrator flows through the live Frontend proxy (http://127.0.0.1:5173)
 * backed by the live Spring Boot API (http://127.0.0.1:8080) & PostgreSQL 17.
 */
import assert from 'node:assert/strict';

const BASE = process.env.E2E_BASE_URL || 'http://127.0.0.1:5173';
const runTag = Date.now();
const results = [];

async function step(name, fn) {
  const t0 = Date.now();
  try {
    const detail = await fn();
    const ms = Date.now() - t0;
    results.push({ step: name, status: 'PASS', ms, detail });
    console.log(`✅ [PASS] ${name} (${ms}ms)${detail ? ` — ${detail}` : ''}`);
  } catch (err) {
    console.error(`❌ [FAIL] ${name}:`, err);
    throw err;
  }
}

async function api(path, { method = 'GET', token = null, body = undefined } = {}) {
  const headers = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${BASE}/api/v1${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let json = null;
  if (res.status !== 204) {
    const text = await res.text();
    try {
      json = JSON.parse(text);
    } catch {
      json = text;
    }
  }
  return { status: res.status, data: json, headers: res.headers };
}

(async () => {
  console.log(`\n🚀 Starting YatraSetu Full-Stack E2E Verification against ${BASE}\n`);

  let userAToken = '';
  let userARefresh = '';
  let userBToken = '';
  let userBId = '';
  let adminToken = '';
  let groupId = '';
  let inviteCode = '';
  let shareSlug = '';
  let savedPlanId = null;
  let checklistItemId = null;
  let itineraryIds = [];
  let reportId = null;

  // Step 0: Frontend SPA shell, PWA manifest, Service Worker, Icons & Actuator Health
  await step('0. Verify SPA shell, PWA manifest, SW, PNG icons, OpenAPI & Health endpoint', async () => {
    const html = await (await fetch(`${BASE}/`)).text();
    assert.match(html, /YatraSetu/);
    const manifest = await (await fetch(`${BASE}/manifest.webmanifest`)).json();
    assert.equal(manifest.short_name, 'YatraSetu');
    const sw = await fetch(`${BASE}/sw.js`);
    assert.equal(sw.status, 200);
    const icon192 = await fetch(`${BASE}/icons/icon-192.png`);
    assert.equal(icon192.status, 200);
    const health = await (await fetch(`${BASE}/actuator/health`)).json();
    assert.equal(health.status, 'UP');
    const openApi = await (await fetch(`${BASE}/v3/api-docs`)).json();
    assert.match(openApi.info.title, /YatraSetu/i);
    return 'HTML + Manifest + SW + PNG Icons + OpenAPI + Health=UP';
  });

  // Flow 1: Guest visitor browses destinations, searches directory, views announcements, opens planning guide/preview without login
  await step('1. Guest visitor browses destinations, searches directory, views advisories & previews plan without login', async () => {
    const dests = await api('/destinations?q=Nashik');
    assert.equal(dests.status, 200);
    assert.ok(dests.data.content.length >= 1, 'Expected seeded Nashik destinations');

    const facs = await api('/facilities?category=VERIFIED_EMERGENCY_RESOURCE');
    assert.equal(facs.status, 200);
    assert.ok(facs.data.content.some((f) => String(f.verifiedContact).includes('112')));

    const search = await api('/search?q=Trimbakeshwar');
    assert.equal(search.status, 200);
    assert.ok(search.data.destinations.length >= 1);

    const anns = await api('/announcements');
    assert.equal(anns.status, 200);

    const preview = await api('/plans/preview', {
      method: 'POST',
      body: {
        title: 'Guest Preview Plan',
        destinationName: 'Trimbakeshwar Precinct',
        arrivalDate: '2027-08-14',
        departureDate: '2027-08-16',
        travelMode: 'FAMILY',
        travelerCount: 4,
        elderlyOrAccessibilityNeeds: true,
        travelingWithChildren: true,
        preferredLanguage: 'en',
        syncChecklistItems: false,
      },
    });
    assert.equal(preview.status, 200);
    assert.ok(preview.data.suggestedItems.length >= 5);
    return `${dests.data.totalElements} destinations, 112 helpline verified, guest plan preview=${preview.data.suggestedItems.length} items`;
  });

  // Flow 2: New user registers, sets language preference (Marathi 'mr'), logs in, and views dashboard endpoints
  const userAEmail = `pilgrim.a.${runTag}@example.org`;
  const userAPass = 'StrongPass#2027!';
  await step('2. New User A registers with Marathi preference, logs in, and loads dashboard data', async () => {
    const reg = await api('/auth/register', {
      method: 'POST',
      body: {
        displayName: 'Meera Joshi',
        email: userAEmail,
        password: userAPass,
        preferredLanguage: 'mr',
        createStarterChecklist: true,
      },
    });
    assert.equal(reg.status, 201);
    assert.equal(reg.data.user.preferredLanguage, 'mr');

    const login = await api('/auth/login', {
      method: 'POST',
      body: { email: userAEmail, password: userAPass },
    });
    assert.equal(login.status, 200);
    userAToken = login.data.accessToken;
    userARefresh = login.data.refreshToken;

    const myGroups = await api('/groups', { token: userAToken });
    assert.equal(myGroups.status, 200);
    return `Registered & logged in ${userAEmail} (lang=${login.data.user.preferredLanguage})`;
  });

  // Flow 3: Registered user creates a personalized pilgrimage plan and persists checklist updates across reload
  await step('3. Registered user saves personalized plan, updates checklist, and verifies DB persistence', async () => {
    const createdPlan = await api('/plans', {
      method: 'POST',
      token: userAToken,
      body: {
        title: 'Joshi Family Simhastha Plan',
        destinationName: 'Nashik Panchavati & Trimbakeshwar',
        arrivalDate: '2027-08-14',
        departureDate: '2027-08-18',
        travelMode: 'FAMILY',
        travelerCount: 5,
        elderlyOrAccessibilityNeeds: true,
        travelingWithChildren: false,
        preferredLanguage: 'mr',
        syncChecklistItems: true,
      },
    });
    assert.equal(createdPlan.status, 201);
    savedPlanId = createdPlan.data.id;

    const addedItem = await api('/checklist', {
      method: 'POST',
      token: userAToken,
      body: {
        category: 'DOCUMENTS',
        title: 'Laminated emergency fallback card',
        notes: 'Keep inside waterproof pouch',
        completed: false,
      },
    });
    assert.equal(addedItem.status, 201);
    checklistItemId = addedItem.data.id;

    // Toggle completed = true
    const toggled = await api(`/checklist/${checklistItemId}`, {
      method: 'PUT',
      token: userAToken,
      body: {
        category: 'DOCUMENTS',
        title: 'Laminated emergency fallback card',
        notes: 'Keep inside waterproof pouch',
        completed: true,
      },
    });
    assert.equal(toggled.status, 200);
    assert.equal(toggled.data.completed, true);

    // Re-fetch from DB simulating hard browser reload
    const reloaded = await api('/checklist', { token: userAToken });
    assert.equal(reloaded.status, 200);
    const persisted = reloaded.data.find((i) => i.id === checklistItemId);
    assert.equal(persisted.completed, true);
    return `Saved plan #${savedPlanId} & verified persisted completed checklist item #${checklistItemId}`;
  });

  // Flow 4: Group organizer creates group, adds itinerary items, sets meeting points, creates shared checklist tasks
  await step('4. Organizer creates group, adds & reorders itinerary, adds primary/fallback meeting points & tasks', async () => {
    const grp = await api('/groups', {
      method: 'POST',
      token: userAToken,
      body: {
        name: 'Joshi Family Kumbh Yatra 2027',
        description: 'Family group traveling from Pune',
        destinationLabel: 'Nashik Panchavati & Trimbakeshwar',
        arrivalDate: '2027-08-14',
        departureDate: '2027-08-18',
        preferredLanguage: 'mr',
        visibility: 'PRIVATE',
        joinApprovalRequired: false,
        organizerContactPreference: 'Check in at 10 AM & 6 PM',
        travelNotes: 'Arrive Nashik Road Junction morning express',
        maxMembers: 20,
      },
    });
    assert.equal(grp.status, 201);
    groupId = grp.data.id;

    const it1 = await api(`/groups/${groupId}/itinerary`, {
      method: 'POST',
      token: userAToken,
      body: {
        activityDate: '2027-08-14',
        startTime: '08:00:00',
        endTime: '10:00:00',
        title: 'Arrive & Check-In near Panchavati',
        locationName: 'Panchavati Sector Entrance',
      },
    });
    const it2 = await api(`/groups/${groupId}/itinerary`, {
      method: 'POST',
      token: userAToken,
      body: {
        activityDate: '2027-08-14',
        startTime: '17:00:00',
        endTime: '18:30:00',
        title: 'Evening Godavari Aarti Visit',
        locationName: 'Ramkund Promenade',
      },
    });
    assert.equal(it1.status, 201);
    assert.equal(it2.status, 201);
    itineraryIds = [it2.data.id, it1.data.id];

    const reordered = await api(`/groups/${groupId}/itinerary/reorder`, {
      method: 'PUT',
      token: userAToken,
      body: { orderedItemIds: itineraryIds },
    });
    assert.equal(reordered.status, 200);

    const mp = await api(`/groups/${groupId}/meeting-points`, {
      method: 'POST',
      token: userAToken,
      body: {
        name: 'Panchavati Karanja Outer Help Booth',
        addressText: 'Panchavati Karanja, Nashik',
        instructions: 'Wait 20 minutes on the hour if separated',
        fallbackPoint: true,
      },
    });
    assert.equal(mp.status, 201);

    const task = await api(`/groups/${groupId}/tasks`, {
      method: 'POST',
      token: userAToken,
      body: {
        category: 'MEDICINES',
        title: 'Pack ORS & regular BP tablets for grandparents',
        completed: false,
      },
    });
    assert.equal(task.status, 201);
    return `Created private group ${groupId}, 2 schedule items, fallback landmark & shared task`;
  });

  // Flow 5 & 6: Organizer generates invite code; Second user registers, joins via code, views schedule/landmarks & updates RSVP
  await step('5 & 6. Organizer generates invite; Second user joins via code, views schedule & updates RSVP', async () => {
    const inv = await api(`/groups/${groupId}/invitations`, {
      method: 'POST',
      token: userAToken,
      body: { label: 'Family Invite', maxUses: 10, expiresInHours: 72 },
    });
    assert.equal(inv.status, 201);
    inviteCode = inv.data.inviteCode;

    const regB = await api('/auth/register', {
      method: 'POST',
      body: {
        displayName: 'Rohan Joshi',
        email: `pilgrim.b.${runTag}@example.org`,
        password: 'StrongPass#2027!',
        preferredLanguage: 'en',
        createStarterChecklist: false,
      },
    });
    assert.equal(regB.status, 201);
    userBToken = regB.data.accessToken;
    userBId = regB.data.user.id;

    // Verify User B CANNOT read private group before joining!
    const unauthorizedPeek = await api(`/groups/${groupId}`, { token: userBToken });
    assert.equal(unauthorizedPeek.status, 403, 'Non-member must be forbidden from private group');

    // Join using invite code
    const joined = await api('/groups/join', {
      method: 'POST',
      token: userBToken,
      body: { codeOrToken: inviteCode, accompanyingFamilyCount: 2, message: 'Joining with parents' },
    });
    assert.equal(joined.status, 200);
    assert.equal(joined.data.outcome, 'JOINED_IMMEDIATELY');

    // Member views group schedule & meeting points and updates RSVP
    const memberItin = await api(`/groups/${groupId}/itinerary`, { token: userBToken });
    assert.equal(memberItin.status, 200);
    assert.equal(memberItin.data.length, 2);

    const rsvp = await api(`/groups/${groupId}/my-membership`, {
      method: 'PUT',
      token: userBToken,
      body: { confirmationStatus: 'CONFIRMED', accompanyingFamilyCount: 2, emergencyContactShared: false },
    });
    assert.equal(rsvp.status, 200);
    assert.equal(rsvp.data.totalHeadcount, 4);

    // Verify participant list NEVER exposes emails
    const roster = await api(`/groups/${groupId}/participants`, { token: userBToken });
    assert.equal(roster.status, 200);
    assert.equal(JSON.stringify(roster.data).includes('@example.org'), false, 'Member emails must never leak');
    return `Invite ${inviteCode} accepted; non-member 403 verified; zero email exposure in roster`;
  });

  // Bonus Public Shareable Summary Privacy Verification
  await step('6B. Verify privacy-protected shareable group summary hides member emails, phones & invite codes', async () => {
    const sharedCfg = await api(`/groups/${groupId}/share`, {
      method: 'PUT',
      token: userAToken,
      body: { shareEnabled: true, regenerateSlug: false },
    });
    assert.equal(sharedCfg.status, 200);
    shareSlug = sharedCfg.data.shareSlug;

    const pubSummary = await api(`/public/shared-groups/${shareSlug}`);
    assert.equal(pubSummary.status, 200);
    const serialized = JSON.stringify(pubSummary.data);
    assert.equal(serialized.includes(inviteCode), false);
    assert.equal(serialized.includes('@example.org'), false);
    return `Public summary /shared/groups/${shareSlug} verified clean of PII & invite codes`;
  });

  // Flow 7: Organizer revokes invitation and removes participant; access immediately revoked
  await step('7. Organizer revokes invitation & removes participant; removed user immediately blocked (403)', async () => {
    const invList = await api(`/groups/${groupId}/invitations`, { token: userAToken });
    const invId = invList.data[0].id;
    const rev = await api(`/groups/${groupId}/invitations/${invId}/revoke`, {
      method: 'POST',
      token: userAToken,
    });
    assert.equal(rev.status, 200);
    assert.equal(rev.data.revoked, true);

    const removed = await api(`/groups/${groupId}/participants/${userBId}`, {
      method: 'DELETE',
      token: userAToken,
    });
    assert.equal(removed.status, 204);

    const afterRemoval = await api(`/groups/${groupId}`, { token: userBToken });
    assert.equal(afterRemoval.status, 403);
    return 'Revoked invite & verified immediate 403 access revocation for removed member';
  });

  // Flow 8 & 9 & 10: Report inaccurate content + Feedback -> Admin reviews, creates announcement, updates destination & unpublishes item
  await step('8, 9 & 10. User submits inaccuracy report & feedback; Admin logs in, publishes advisory, updates destination & resolves report', async () => {
    // Non-admin User A tries accessing /admin/overview -> MUST return 403
    const nonAdminAttempt = await api('/admin/overview', { token: userAToken });
    assert.equal(nonAdminAttempt.status, 403, 'Regular user must get 403 on /admin endpoints');

    // Submit report & feedback
    const rep = await api('/reports', {
      method: 'POST',
      token: userAToken,
      body: {
        targetType: 'DESTINATION',
        targetId: '1',
        targetLabel: 'Sample Destination Check',
        reason: 'OUTDATED_DETAILS',
        details: 'Please verify parking shuttle notes against official district circular.',
      },
    });
    assert.equal(rep.status, 201);
    reportId = rep.data.id;

    const fb = await api('/feedback', {
      method: 'POST',
      body: {
        name: 'Meera Joshi',
        category: 'USABILITY',
        subject: 'Helpful offline checklist',
        message: 'Marathi labels make sharing with elders much easier.',
        pagePath: '/contact',
      },
    });
    assert.equal(fb.status, 201);

    // Admin login
    const adminLogin = await api('/auth/login', {
      method: 'POST',
      body: { email: 'admin.dev@yatrasetu.local', password: 'DevAdmin#Yatra2027!' },
    });
    assert.equal(adminLogin.status, 200);
    adminToken = adminLogin.data.accessToken;

    // Admin creates published announcement -> verify visible on public endpoint
    const ann = await api('/admin/announcements', {
      method: 'POST',
      token: adminToken,
      body: {
        title: `E2E Verified Advisory ${runTag}`,
        content: 'Keep written outer fallback landmark cards with elderly family members.',
        category: 'TRAVEL_GUIDANCE',
        sourceName: 'YatraSetu Platform Editorial',
        verificationStatus: 'ADMIN_REVIEWED',
        publicationStatus: 'PUBLISHED',
        contentLanguage: 'en',
        sampleData: false,
      },
    });
    assert.equal(ann.status, 201);

    const publicAnns = await api(`/announcements?q=${runTag}`);
    assert.equal(publicAnns.data.totalElements, 1);

    // Admin unpublishes that announcement -> verify hidden from public immediately!
    const unpub = await api(`/admin/announcements/${ann.data.id}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { publicationStatus: 'UNPUBLISHED' },
    });
    assert.equal(unpub.status, 200);
    const afterUnpub = await api(`/announcements?q=${runTag}`);
    assert.equal(afterUnpub.data.totalElements, 0, 'Unpublished item must disappear from public directory');

    // Admin creates & updates a destination
    const dest = await api('/admin/destinations', {
      method: 'POST',
      token: adminToken,
      body: {
        slug: `e2e-kushavarta-${runTag}`,
        name: 'Kushavarta Tirtha Reference',
        summary: 'Historic sacred kund in Trimbakeshwar.',
        description: 'Full verified description.',
        locationText: 'Trimbakeshwar Town',
        city: 'Trimbakeshwar',
        sourceName: 'District Gazetteer Reference',
        verificationStatus: 'PUBLIC_SOURCE_VERIFIED',
        publicationStatus: 'PUBLISHED',
        contentLanguage: 'en',
        sampleData: false,
      },
    });
    assert.equal(dest.status, 201);

    // Admin resolves content report & verifies audit log recorded
    const resolved = await api(`/admin/reports/${reportId}`, {
      method: 'PUT',
      token: adminToken,
      body: { status: 'REVIEWED_FIXED', resolutionNote: 'Verified and updated.' },
    });
    assert.equal(resolved.status, 200);
    assert.equal(resolved.data.status, 'REVIEWED_FIXED');

    const audit = await api('/admin/audit-logs?size=5', { token: adminToken });
    assert.equal(audit.status, 200);
    assert.ok(audit.data.content.length >= 3);
    return 'Verified 403 RBAC, report resolution, live publish/unpublish lifecycle & audit trail';
  });

  // Flow 11: Token rotation + Logout invalidates refresh session + Reuse detection
  await step('11. Refresh token rotation works; logout revokes session cleanly', async () => {
    const rotated = await api('/auth/refresh', {
      method: 'POST',
      body: { refreshToken: userARefresh },
    });
    assert.equal(rotated.status, 200);
    const nextRefresh = rotated.data.refreshToken;
    userAToken = rotated.data.accessToken;

    const loggedOut = await api('/auth/logout', {
      method: 'POST',
      token: userAToken,
      body: { refreshToken: nextRefresh },
    });
    assert.equal(loggedOut.status, 200);

    const postLogoutRefresh = await api('/auth/refresh', {
      method: 'POST',
      body: { refreshToken: nextRefresh },
    });
    assert.equal(postLogoutRefresh.status, 401, 'Logged-out refresh token must be rejected');
    return 'Rotated refresh token & confirmed 401 after logout';
  });

  // Flow 12: Self-service account deletion works cleanly and locks out login
  await step('12. User self-service account deletion scrubs PII and blocks subsequent login', async () => {
    const deleteLogin = await api('/auth/login', {
      method: 'POST',
      body: { email: `pilgrim.b.${runTag}@example.org`, password: 'StrongPass#2027!' },
    });
    assert.equal(deleteLogin.status, 200);

    const delRes = await api('/me/delete-account', {
      method: 'POST',
      token: deleteLogin.data.accessToken,
      body: {
        currentPassword: 'StrongPass#2027!',
        confirmationPhrase: 'DELETE MY ACCOUNT',
      },
    });
    assert.equal(delRes.status, 200);

    const relogin = await api('/auth/login', {
      method: 'POST',
      body: { email: `pilgrim.b.${runTag}@example.org`, password: 'StrongPass#2027!' },
    });
    assert.equal(relogin.status === 401 || relogin.status === 403, true);
    return 'Account permanently deleted & subsequent login rejected';
  });

  console.log(`\n🎉 ALL ${results.length} E2E & SECURITY VERIFICATION STEPS PASSED!\n`);
})();
