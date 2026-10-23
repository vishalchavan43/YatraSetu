import React from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { I18nProvider } from '../i18n/I18nContext';
import { ToastProvider } from '../context/ToastContext';
import { AuthProvider } from '../context/AuthContext';
import { YatraSetuRoutes } from '../App';
import { buildMapLinks } from '../lib/mapProvider';
import {
  clearAllOfflineUserSnapshots,
  loadOfflineChecklistSnapshot,
  saveOfflineChecklistSnapshot,
} from '../api/client';

function createTestWrapper(initialEntries: string[]) {
  const qc = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={qc}>
      <I18nProvider>
        <ToastProvider>
          <AuthProvider>
            <MemoryRouter initialEntries={initialEntries}>
              <YatraSetuRoutes />
            </MemoryRouter>
          </AuthProvider>
        </ToastProvider>
      </I18nProvider>
    </QueryClientProvider>
  );
}

describe('YatraSetu Frontend Component & Flow Verification', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/api/v1/meta/status')) {
        return new Response(
          JSON.stringify({
            environment: 'development',
            sampleDataSeeded: true,
            smtpConfigured: false,
            activeEvents: [],
            publicSettings: {},
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/v1/destinations')) {
        return new Response(
          JSON.stringify({
            content: [
              {
                id: 1,
                eventId: 1,
                slug: 'nashik-ramkund-panchavati',
                name: 'Ramkund & Panchavati Precinct',
                nameHi: 'रामकुंड और पंचवटी परिसर',
                nameMr: 'रामकुंड आणि पंचवटी परिसर',
                summary: 'Historic Godavari riverfront ghat corridor in Nashik.',
                description: 'Detailed overview.',
                visitingNotes: null,
                accessibilityNotes: null,
                city: 'Nashik',
                locationText: 'Panchavati, Nashik',
                latitude: 20.0086,
                longitude: 73.7924,
                contentLanguage: 'en',
                sourceName: 'Nashik Reference',
                sourceUrl: null,
                verificationStatus: 'PUBLIC_SOURCE_VERIFIED',
                publicationStatus: 'PUBLISHED',
                lastVerifiedAt: '2026-10-23T00:00:00Z',
                sampleData: false,
                updatedAt: '2026-10-23T00:00:00Z',
              },
            ],
            page: 0,
            size: 4,
            totalElements: 1,
            totalPages: 1,
            hasNext: false,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/v1/facilities') || url.includes('/api/v1/announcements')) {
        return new Response(
          JSON.stringify({
            content: [],
            page: 0,
            size: 6,
            totalElements: 0,
            totalPages: 0,
            hasNext: false,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/api/v1/faqs')) {
        return new Response(JSON.stringify([]), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ message: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    });
  });

  it('renders public Home Page with independent notice, destination card, and verification badge without requiring login', async () => {
    createTestWrapper(['/']);
    expect(
      await screen.findByText(/Coordinate your family or pilgrimage group with clarity and calm/i)
    ).toBeInTheDocument();
    expect(await screen.findByText('Ramkund & Panchavati Precinct')).toBeInTheDocument();
    expect(screen.getByText('Public Source Verified')).toBeInTheDocument();
  });

  it('switches UI language dynamically across English, Hindi, and Marathi and updates localized destination titles', async () => {
    createTestWrapper(['/']);
    await screen.findByText('Ramkund & Panchavati Precinct');

    const langSelect = screen.getByLabelText('Select language');
    fireEvent.change(langSelect, { target: { value: 'hi' } });

    await waitFor(() => {
      expect(document.documentElement.lang).toBe('hi');
      expect(screen.getByText('रामकुंड और पंचवटी परिसर')).toBeInTheDocument();
    });

    fireEvent.change(langSelect, { target: { value: 'mr' } });
    await waitFor(() => {
      expect(document.documentElement.lang).toBe('mr');
      expect(screen.getByText('रामकुंड आणि पंचवटी परिसर')).toBeInTheDocument();
    });
  });

  it('redirects unauthenticated visitors away from protected /dashboard to /login', async () => {
    createTestWrapper(['/dashboard']);
    expect(await screen.findByText('Sign in to YatraSetu')).toBeInTheDocument();
  });

  it('allows guests to open the Personalized Pilgrimage Planner without an account', async () => {
    createTestWrapper(['/planner']);
    expect(await screen.findByText('Personalized Pilgrimage Planner')).toBeInTheDocument();
  });

  it('isolates offline checklist cache by user ID and clears snapshot cleanly on logout', () => {
    saveOfflineChecklistSnapshot('user-1', [
      {
        id: 101,
        planId: null,
        category: 'DOCUMENTS',
        title: 'Carry photo ID',
        notes: null,
        completed: false,
        completedAt: null,
        dueDate: null,
        defaultTemplate: false,
        sortOrder: 0,
        sampleContent: false,
        createdAt: '2026-10-23T00:00:00Z',
        updatedAt: '2026-10-23T00:00:00Z',
      },
    ]);
    expect(loadOfflineChecklistSnapshot('user-1')?.items).toHaveLength(1);
    expect(loadOfflineChecklistSnapshot('user-2')).toBeNull();

    clearAllOfflineUserSnapshots();
    expect(loadOfflineChecklistSnapshot('user-1')).toBeNull();
  });

  it('builds OpenStreetMap embed and external directions links with fallback when coordinates are absent', () => {
    const withCoords = buildMapLinks({
      name: 'Ramkund',
      latitude: 20.0086,
      longitude: 73.7924,
    });
    expect(withCoords.hasCoordinates).toBe(true);
    expect(withCoords.embedIframeUrl).toContain('openstreetmap.org/export/embed.html');

    const textOnly = buildMapLinks({
      name: 'Nashik Road Station',
      addressText: 'Nashik Road, Maharashtra',
    });
    expect(textOnly.hasCoordinates).toBe(false);
    expect(textOnly.embedIframeUrl).toBeNull();
    expect(textOnly.viewMapUrl).toContain('openstreetmap.org/search');
  });
});
