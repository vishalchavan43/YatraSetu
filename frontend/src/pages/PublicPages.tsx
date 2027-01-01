import React, { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowRight,
  Calendar,
  CheckSquare,
  Compass,
  Flag,
  HelpCircle,
  Info,
  MapPin,
  Megaphone,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useI18n } from '../i18n/I18nContext';
import { useToast } from '../context/ToastContext';
import { ANNOUNCEMENT_CATEGORY_LABELS, FACILITY_CATEGORY_LABELS } from '../lib/constants';
import {
  Announcement,
  AnnouncementCategory,
  Destination,
  Facility,
  FacilityCategory,
  FaqItem,
  FeedbackCategory,
  PagedResponse,
  PlatformStatus,
  PublicSharedGroupSummary,
} from '../types/api';
import {
  EmptyStateCard,
  ErrorAlert,
  LoadingState,
  LocationMapCard,
  PaginationBar,
  ReportContentModal,
  VerificationBadge,
} from '../components/ui/CommonUI';

function displayLocalizedDestName(d: Destination, lang: string) {
  if (lang === 'hi' && d.nameHi) return d.nameHi;
  if (lang === 'mr' && d.nameMr) return d.nameMr;
  return d.name;
}

// 1. HOME PAGE
export function HomePage() {
  const { t, language } = useI18n();
  const [quickFilter, setQuickFilter] = useState('');

  const { data: status } = useQuery({
    queryKey: ['platformStatus'],
    queryFn: () => apiRequest<PlatformStatus>('/meta/status'),
  });

  const { data: destinationsPage, isLoading: destLoading } = useQuery({
    queryKey: ['homeDestinations', quickFilter],
    queryFn: () =>
      apiRequest<PagedResponse<Destination>>(
        `/destinations?q=${encodeURIComponent(quickFilter)}&size=4`
      ),
  });

  const { data: facilitiesPage } = useQuery({
    queryKey: ['homeFacilities', quickFilter],
    queryFn: () =>
      apiRequest<PagedResponse<Facility>>(
        `/facilities?q=${encodeURIComponent(quickFilter)}&size=6`
      ),
  });

  const { data: announcementsPage } = useQuery({
    queryKey: ['homeAnnouncements'],
    queryFn: () => apiRequest<PagedResponse<Announcement>>('/announcements?size=3'),
  });

  const { data: faqs } = useQuery({
    queryKey: ['homeFaqs'],
    queryFn: () => apiRequest<FaqItem[]>('/faqs'),
  });

  return (
    <div>
      {/* Calm, Grounded Hero Section */}
      <section className="border-b border-sand-200 bg-white">
        <div className="ys-container py-12 lg:py-16">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-saffron-200 bg-saffron-50 px-3 py-1 text-xs font-semibold text-saffron-800">
                <Compass className="h-3.5 w-3.5" />
                <span>{t.hero.eyebrow}</span>
              </div>
              <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl lg:text-[2.65rem] lg:leading-[1.15]">
                {t.hero.title}
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
                {t.hero.subtitle}
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                <Link to="/planner" className="ys-btn-primary !px-5 !py-3 !text-base">
                  {t.hero.primaryCta}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link to="/groups" className="ys-btn-navy !px-5 !py-3 !text-base">
                  <Users className="h-4 w-4" />
                  {t.hero.secondaryCta}
                </Link>
              </div>

              <p className="mt-5 flex items-start gap-2 text-xs text-slate-500">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                <span>{t.brand.independentNotice}</span>
              </p>
            </div>

            {/* Practical Coordination Snapshot Card (Zero fake stats, real product workflow preview) */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-sand-200 bg-sand-50 p-6 shadow-sm">
                <div className="flex items-center justify-between border-b border-sand-200 pb-4">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-saffron-700">
                      How Group Coordination Works
                    </span>
                    <h2 className="mt-0.5 text-lg font-bold text-navy-900">
                      Built for families & pilgrim groups
                    </h2>
                  </div>
                  <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                    100% Free
                  </span>
                </div>
                <ol className="mt-4 space-y-3.5 text-sm">
                  <li className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy-900 text-xs font-bold text-white">
                      1
                    </span>
                    <div>
                      <p className="font-semibold text-navy-900">Create a private group or personal trip plan</p>
                      <p className="text-xs text-slate-600">
                        Set arrival/departure dates for Nashik Panchavati, Trimbakeshwar, or another destination.
                      </p>
                    </div>
                  </li>
                  <li className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy-900 text-xs font-bold text-white">
                      2
                    </span>
                    <div>
                      <p className="font-semibold text-navy-900">Invite companions securely by code or link</p>
                      <p className="text-xs text-slate-600">
                        Track headcounts without collecting children’s sensitive personal details.
                      </p>
                    </div>
                  </li>
                  <li className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy-900 text-xs font-bold text-white">
                      3
                    </span>
                    <div>
                      <p className="font-semibold text-navy-900">Share schedules, fallback landmarks & checklists</p>
                      <p className="text-xs text-slate-600">
                        Everyone sees chronological plans, primary & outer meeting points, and preparation tasks.
                      </p>
                    </div>
                  </li>
                </ol>
                {status?.sampleDataSeeded && (
                  <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs text-amber-900">
                    <strong>Development mode notice:</strong> Sample directory entries are clearly marked so you can review and replace them with verified records in the Admin Console before production launch.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Planning Features Grid */}
      <section className="ys-container py-12">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: <Users className="h-5 w-5 text-saffron-600" />,
              title: 'Private Group Coordination',
              desc: 'Non-sequential invite codes, optional join approval, role controls, and headcount tracking.',
              link: '/groups',
              cta: 'Open Groups',
            },
            {
              icon: <Calendar className="h-5 w-5 text-saffron-600" />,
              title: 'Personalized Trip Planner',
              desc: 'Deterministic preparation guide tailored to travel dates, group size, elders, and children.',
              link: '/planner',
              cta: 'Build a Plan',
            },
            {
              icon: <MapPin className="h-5 w-5 text-saffron-600" />,
              title: 'Meeting Points & Maps',
              desc: 'Set primary and outer fallback landmarks with one-tap external directions and map previews.',
              link: '/explore',
              cta: 'Explore Sites',
            },
            {
              icon: <CheckSquare className="h-5 w-5 text-saffron-600" />,
              title: 'Low-Connectivity Checklists',
              desc: 'Install as a PWA so cached checklists and previously opened guides stay readable offline.',
              link: '/guide',
              cta: 'Read Guide',
            },
          ].map((card) => (
            <div key={card.title} className="ys-card flex flex-col justify-between p-5">
              <div>
                <div className="inline-flex rounded-lg bg-saffron-50 p-2.5">{card.icon}</div>
                <h3 className="mt-3.5 text-base font-bold text-navy-900">{card.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600">{card.desc}</p>
              </div>
              <Link
                to={card.link}
                className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-saffron-700 hover:text-saffron-800"
              >
                {card.cta} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Live Searchable Destination & Facility Directory Section */}
      <section className="border-y border-sand-200 bg-white py-12">
        <div className="ys-container">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <h2 className="text-2xl font-bold text-navy-900">
                Search Destinations & Essential Facilities
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Every record displays its source and verification status clearly.
              </p>
            </div>
            <div className="relative w-full md:w-96">
              <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={quickFilter}
                onChange={(e) => setQuickFilter(e.target.value)}
                placeholder="Filter e.g. Ramkund, Trimbakeshwar, Railway, 112..."
                aria-label="Filter destinations and facilities"
                className="ys-input !pl-10"
              />
            </div>
          </div>

          {destLoading ? (
            <LoadingState />
          ) : (
            <div className="mt-6 grid gap-5 md:grid-cols-2">
              {destinationsPage?.content.map((d) => (
                <article key={d.id} className="ys-card flex flex-col justify-between p-5 transition hover:border-saffron-500/50">
                  <div>
                    <VerificationBadge
                      status={d.verificationStatus}
                      sampleData={d.sampleData}
                      contentLanguage={d.contentLanguage}
                    />
                    <h3 className="mt-3 text-lg font-bold text-navy-900">
                      <Link to={`/destinations/${d.slug}`} className="hover:text-saffron-700">
                        {displayLocalizedDestName(d, language)}
                      </Link>
                    </h3>
                    <p className="mt-1 text-xs font-medium text-slate-500">{d.locationText}</p>
                    <p className="mt-2 text-sm text-slate-600 line-clamp-2">{d.summary}</p>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-sand-100 pt-3 text-xs">
                    <span className="text-slate-500">City: {d.city}</span>
                    <Link
                      to={`/destinations/${d.slug}`}
                      className="font-semibold text-saffron-700 hover:underline"
                    >
                      View details & map →
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}

          {facilitiesPage && facilitiesPage.content.length > 0 && (
            <div className="mt-8">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                  Essential Services & Transit Reference
                </h3>
                <Link to="/facilities" className="text-xs font-semibold text-saffron-700 hover:underline">
                  Browse all 13 categories →
                </Link>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {facilitiesPage.content.map((f) => (
                  <div key={f.id} className="rounded-xl border border-sand-200 bg-sand-50/60 p-4">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-saffron-700">
                      {FACILITY_CATEGORY_LABELS[f.category]}
                    </span>
                    <h4 className="mt-1 text-sm font-bold text-navy-900">{f.name}</h4>
                    <p className="mt-1 text-xs text-slate-600 line-clamp-2">{f.description}</p>
                    {f.verifiedContact && (
                      <p className="mt-2 text-xs font-semibold text-emerald-800">
                        Contact / Helpline: {f.verifiedContact}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Published Announcements & FAQs */}
      <section className="ys-container py-12">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-xl font-bold text-navy-900">
                <Megaphone className="h-5 w-5 text-saffron-600" />
                Published Advisories & Guidance
              </h2>
              <Link to="/announcements" className="text-xs font-semibold text-saffron-700 hover:underline">
                View all →
              </Link>
            </div>
            <div className="mt-4 space-y-3.5">
              {announcementsPage?.content.length ? (
                announcementsPage.content.map((a) => (
                  <article key={a.id} className="ys-card p-5">
                    <VerificationBadge
                      status={a.verificationStatus}
                      sampleData={a.sampleData}
                      contentLanguage={a.contentLanguage}
                    />
                    <h3 className="mt-2.5 text-base font-bold text-navy-900">{a.title}</h3>
                    <p className="mt-1.5 text-sm text-slate-600">{a.content}</p>
                    <p className="mt-3 text-xs text-slate-500">
                      Source: <strong>{a.sourceName}</strong> • Updated{' '}
                      {new Date(a.updatedAt).toLocaleDateString()}
                    </p>
                  </article>
                ))
              ) : (
                <EmptyStateCard
                  title="No active advisories published yet"
                  description="Verified travel advisories will appear here once published by platform administrators."
                />
              )}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-xl font-bold text-navy-900">
                <HelpCircle className="h-5 w-5 text-saffron-600" />
                Frequently Asked Questions
              </h2>
              <Link to="/faq" className="text-xs font-semibold text-saffron-700 hover:underline">
                Full FAQ →
              </Link>
            </div>
            <div className="mt-4 space-y-3">
              {faqs?.slice(0, 5).map((item) => (
                <details key={item.id} className="ys-card group p-4">
                  <summary className="cursor-pointer list-none font-semibold text-navy-900 text-sm flex justify-between items-center">
                    <span>{item.question}</span>
                    <span className="ml-2 text-saffron-600 group-open:rotate-45 transition">+</span>
                  </summary>
                  <p className="mt-2.5 border-t border-sand-100 pt-2.5 text-sm text-slate-600">
                    {item.answer}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

// 2. EXPLORE NASHIK–TRIMBAKESHWAR PAGE
export function ExplorePage() {
  const { language } = useI18n();
  const [city, setCity] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['destinations', q, city, page],
    queryFn: () =>
      apiRequest<PagedResponse<Destination>>(
        `/destinations?q=${encodeURIComponent(q)}&city=${encodeURIComponent(city)}&page=${page}&size=8`
      ),
  });

  return (
    <div className="ys-container py-10">
      <div className="max-w-3xl">
        <span className="text-xs font-bold uppercase tracking-wider text-saffron-700">
          Regional Pilgrimage Directory
        </span>
        <h1 className="mt-1 text-3xl font-extrabold text-navy-900">
          Explore Nashik & Trimbakeshwar
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Simhastha Kumbh Mela activities span two distinct geographic zones roughly 28–30 km apart:
          the Godavari riverfront ghats in <strong>Nashik (Panchavati & Tapovan)</strong> and the sacred
          <strong> Trimbakeshwar Jyotirlinga</strong> temple town at the foothills of Brahmagiri.
        </p>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <input
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(0);
          }}
          placeholder="Search destinations, ghats, precincts..."
          className="ys-input max-w-sm"
        />
        {['', 'Nashik', 'Trimbakeshwar'].map((c) => (
          <button
            key={c || 'all'}
            type="button"
            onClick={() => {
              setCity(c);
              setPage(0);
            }}
            className={`rounded-lg px-4 py-2 text-xs font-semibold ${
              city === c ? 'bg-navy-900 text-white' : 'bg-white border border-sand-300 text-slate-700'
            }`}
          >
            {c || 'All Zones'}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {isLoading ? (
          <LoadingState />
        ) : error ? (
          <ErrorAlert message={(error as Error).message} onRetry={() => refetch()} />
        ) : !data || data.content.length === 0 ? (
          <EmptyStateCard
            title="No matching destinations"
            description="Try clearing your search filter or switching zones."
            action={
              <button
                type="button"
                onClick={() => {
                  setQ('');
                  setCity('');
                }}
                className="ys-btn-secondary"
              >
                Reset filters
              </button>
            }
          />
        ) : (
          <>
            <div className="grid gap-6 md:grid-cols-2">
              {data.content.map((d) => (
                <article key={d.id} className="ys-card flex flex-col justify-between p-6">
                  <div>
                    <VerificationBadge
                      status={d.verificationStatus}
                      sampleData={d.sampleData}
                      contentLanguage={d.contentLanguage}
                    />
                    <h2 className="mt-3 text-xl font-bold text-navy-900">
                      <Link to={`/destinations/${d.slug}`} className="hover:text-saffron-700">
                        {displayLocalizedDestName(d, language)}
                      </Link>
                    </h2>
                    <p className="mt-1 text-xs font-medium text-slate-500">{d.locationText}</p>
                    <p className="mt-3 text-sm text-slate-600">{d.summary}</p>
                    {d.accessibilityNotes && (
                      <p className="mt-3 rounded-lg bg-sand-50 p-2.5 text-xs text-slate-600">
                        <strong>Accessibility note:</strong> {d.accessibilityNotes}
                      </p>
                    )}
                  </div>
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-sand-100 pt-4">
                    <Link to={`/destinations/${d.slug}`} className="ys-btn-primary !py-2 !text-xs">
                      Open Destination Guide
                    </Link>
                    <Link
                      to={`/planner?destination=${encodeURIComponent(d.name)}&destinationId=${d.id}`}
                      className="ys-btn-secondary !py-2 !text-xs"
                    >
                      Plan Visit Here
                    </Link>
                  </div>
                </article>
              ))}
            </div>
            <PaginationBar page={page} totalPages={data.totalPages} onPageChange={setPage} />
          </>
        )}
      </div>
    </div>
  );
}

// 3. PILGRIMAGE PLANNING GUIDE PAGE
export function PlanningGuidePage() {
  return (
    <div className="ys-container py-10">
      <div className="max-w-3xl">
        <span className="text-xs font-bold uppercase tracking-wider text-saffron-700">
          Practical Preparation Handbook
        </span>
        <h1 className="mt-1 text-3xl font-extrabold text-navy-900">
          Pilgrimage Planning & Group Coordination Guide
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Practical steps designed around real crowd coordination challenges — without relying on
          mobile internet staying fast at riverfront ghats.
        </p>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {[
          {
            step: '01',
            title: 'Two-Landmark Meeting Rule (Primary + Outer Fallback)',
            points: [
              'Police crowd-control routes often turn inner ghat lanes into one-way corridors.',
              'Always set (a) a local check-in point and (b) an outer fallback landmark outside inner barricades if someone gets separated.',
              'Record both landmarks inside your YatraSetu group AND write the outer landmark on paper cards.',
            ],
          },
          {
            step: '02',
            title: 'Accompanying Elders & Children Without Oversharing PII',
            points: [
              'Carry pocket paper slips for young children and senior elders listing guardian name and phone number.',
              'Pack regular prescription medicines with a 2–3 day buffer and doctor prescription note.',
              'You do not need to upload children’s personal details online — YatraSetu tracks headcount safely by count alone.',
            ],
          },
          {
            step: '03',
            title: 'Nashik City vs. Trimbakeshwar Transit Realism',
            points: [
              'Panchavati/Ramkund and Trimbakeshwar are ~28–30 km apart by road.',
              'On major festival days, private vehicles are held at outer parking zones with shuttle transfers.',
              'Avoid scheduling tight back-to-back activities across both towns on the same morning.',
            ],
          },
          {
            step: '04',
            title: 'Low-Connectivity & Battery Discipline',
            points: [
              'Install YatraSetu on your home screen before leaving home so public pages and your checklist are cached.',
              'Agree on fixed clock check-in times (e.g., 10:00 AM & 2:00 PM) rather than continuous phone calls.',
              'In any life-safety or medical emergency anywhere in India, dial 112 directly on cellular voice.',
            ],
          },
        ].map((sec) => (
          <section key={sec.step} className="ys-card p-6">
            <span className="text-xs font-extrabold text-saffron-600">STEP {sec.step}</span>
            <h2 className="mt-1 text-lg font-bold text-navy-900">{sec.title}</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-600">
              {sec.points.map((pt) => (
                <li key={pt}>{pt}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <div className="mt-8 ys-card flex flex-wrap items-center justify-between gap-4 bg-navy-900 p-6 text-white">
        <div>
          <h2 className="text-lg font-bold">Ready to build your custom preparation checklist?</h2>
          <p className="mt-1 text-sm text-slate-300">
            Generate a deterministic checklist for your exact dates and group composition — no account required to preview.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/planner" className="ys-btn-primary">
            Launch Personalized Planner
          </Link>
          <Link to="/groups/new" className="ys-btn-secondary">
            Create Group
          </Link>
        </div>
      </div>
    </div>
  );
}

// 4. DESTINATION DETAILS PAGE
export function DestinationDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { language } = useI18n();
  const [reportOpen, setReportOpen] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ['destination', slug],
    queryFn: () =>
      apiRequest<{ destination: Destination; nearbyFacilities: Facility[] }>(
        `/destinations/${encodeURIComponent(slug || '')}`
      ),
    enabled: Boolean(slug),
  });

  if (isLoading) return <LoadingState />;
  if (error || !data) {
    return (
      <div className="ys-container py-12">
        <ErrorAlert message={error ? (error as Error).message : 'Destination not found.'} />
      </div>
    );
  }

  const { destination: d, nearbyFacilities } = data;

  return (
    <div className="ys-container py-10">
      <Link to="/explore" className="text-xs font-semibold text-saffron-700 hover:underline">
        ← Back to Explore Destinations
      </Link>

      <div className="mt-4 grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="ys-card p-6 sm:p-8">
            <VerificationBadge
              status={d.verificationStatus}
              sampleData={d.sampleData}
              contentLanguage={d.contentLanguage}
            />
            <h1 className="mt-3 text-2xl font-extrabold text-navy-900 sm:text-3xl">
              {displayLocalizedDestName(d, language)}
            </h1>
            <p className="mt-1 text-sm font-medium text-slate-500">{d.locationText}</p>
            <p className="mt-4 text-base leading-relaxed text-slate-700">{d.description}</p>

            {d.visitingNotes && (
              <div className="mt-5 rounded-xl border border-sand-200 bg-sand-50 p-4">
                <h2 className="text-sm font-bold text-navy-900">Visiting & Coordination Notes</h2>
                <p className="mt-1 text-sm text-slate-700">{d.visitingNotes}</p>
              </div>
            )}

            {d.accessibilityNotes && (
              <div className="mt-4 rounded-xl border border-sky-200 bg-sky-50/60 p-4">
                <h2 className="text-sm font-bold text-navy-900">Accessibility & Senior Pilgrim Notes</h2>
                <p className="mt-1 text-sm text-slate-700">{d.accessibilityNotes}</p>
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-sand-200 pt-4 text-xs text-slate-500">
              <div>
                Source: <strong>{d.sourceName || 'Platform Directory'}</strong>
                {d.sourceUrl && (
                  <>
                    {' '}
                    •{' '}
                    <a
                      href={d.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-saffron-700 underline"
                    >
                      Source Link
                    </a>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={() => setReportOpen(true)}
                className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-red-700"
              >
                <Flag className="h-3.5 w-3.5" />
                Report inaccurate details
              </button>
            </div>
          </div>

          <LocationMapCard
            name={d.name}
            addressText={d.locationText}
            latitude={d.latitude}
            longitude={d.longitude}
            showEmbed={true}
          />
        </div>

        <aside className="space-y-6 lg:col-span-4">
          <div className="ys-card p-6">
            <h2 className="text-base font-bold text-navy-900">Coordinate a Visit Here</h2>
            <p className="mt-1 text-xs text-slate-600">
              Start a private family group or build a custom packing checklist for this destination.
            </p>
            <div className="mt-4 flex flex-col gap-2.5">
              <Link
                to={`/groups/new?destination=${encodeURIComponent(d.name)}&destinationId=${d.id}`}
                className="ys-btn-primary w-full"
              >
                Create Group for {d.city}
              </Link>
              <Link
                to={`/planner?destination=${encodeURIComponent(d.name)}&destinationId=${d.id}`}
                className="ys-btn-secondary w-full"
              >
                Open in Trip Planner
              </Link>
            </div>
          </div>

          <div className="ys-card p-6">
            <h2 className="text-base font-bold text-navy-900">Associated Facilities & Services</h2>
            {nearbyFacilities.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">
                No linked facilities recorded yet. Browse the full directory for city-wide listings.
              </p>
            ) : (
              <div className="mt-3 space-y-3">
                {nearbyFacilities.map((f) => (
                  <div key={f.id} className="rounded-lg border border-sand-200 p-3">
                    <span className="text-[10px] font-bold uppercase text-saffron-700">
                      {FACILITY_CATEGORY_LABELS[f.category]}
                    </span>
                    <h3 className="text-sm font-semibold text-navy-900">{f.name}</h3>
                    <p className="mt-0.5 text-xs text-slate-600">{f.addressText}</p>
                    {f.verifiedContact && (
                      <p className="mt-1 text-xs font-semibold text-emerald-800">
                        Helpline: {f.verifiedContact}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>

      <ReportContentModal
        open={reportOpen}
        targetType="DESTINATION"
        targetId={String(d.id)}
        targetLabel={d.name}
        onClose={() => setReportOpen(false)}
      />
    </div>
  );
}

// 5. FACILITIES & SERVICES DIRECTORY PAGE
export function FacilitiesDirectoryPage() {
  const [searchParams] = useSearchParams();
  const [q, setQ] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState<string>(searchParams.get('category') || '');
  const [city, setCity] = useState('');
  const [page, setPage] = useState(0);
  const [reportTarget, setReportTarget] = useState<Facility | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ['facilitiesDirectory', q, category, city, page],
    queryFn: () =>
      apiRequest<PagedResponse<Facility>>(
        `/facilities?q=${encodeURIComponent(q)}&category=${encodeURIComponent(
          category
        )}&city=${encodeURIComponent(city)}&page=${page}&size=9`
      ),
  });

  return (
    <div className="ys-container py-10">
      <h1 className="text-3xl font-extrabold text-navy-900">Facilities & Services Directory</h1>
      <p className="mt-1 max-w-3xl text-sm text-slate-600">
        Searchable reference directory across transit hubs, medical resources, drinking water, sanitation,
        help desks, emergency contacts, and accessibility notes. YatraSetu never claims live occupancy or availability unless confirmed by a verified source.
      </p>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <input
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(0);
          }}
          placeholder="Search facility name, address, or helpline..."
          className="ys-input"
        />
        <select
          value={category}
          aria-label="Filter by facility category"
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(0);
          }}
          className="ys-input"
        >
          <option value="">All 13 Categories</option>
          {(Object.keys(FACILITY_CATEGORY_LABELS) as FacilityCategory[]).map((cat) => (
            <option key={cat} value={cat}>
              {FACILITY_CATEGORY_LABELS[cat]}
            </option>
          ))}
        </select>
        <select
          value={city}
          aria-label="Filter by city"
          onChange={(e) => {
            setCity(e.target.value);
            setPage(0);
          }}
          className="ys-input"
        >
          <option value="">All Cities / Towns</option>
          <option value="Nashik">Nashik</option>
          <option value="Trimbakeshwar">Trimbakeshwar</option>
        </select>
      </div>

      <div className="mt-6">
        {isLoading ? (
          <LoadingState />
        ) : error ? (
          <ErrorAlert message={(error as Error).message} />
        ) : !data || data.content.length === 0 ? (
          <EmptyStateCard
            title="No facilities match your current filters"
            description="Clear filters to browse all directory categories."
            action={
              <button
                type="button"
                onClick={() => {
                  setQ('');
                  setCategory('');
                  setCity('');
                }}
                className="ys-btn-secondary"
              >
                Clear filters
              </button>
            }
          />
        ) : (
          <>
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {data.content.map((f) => (
                <article key={f.id} className="ys-card flex flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wide text-saffron-700">
                        {FACILITY_CATEGORY_LABELS[f.category]}
                      </span>
                      {f.sponsored && (
                        <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-900">
                          Sponsored
                        </span>
                      )}
                    </div>
                    <div className="mt-2">
                      <VerificationBadge
                        status={f.verificationStatus}
                        sampleData={f.sampleData}
                        contentLanguage={f.contentLanguage}
                      />
                    </div>
                    <h2 className="mt-3 text-base font-bold text-navy-900">{f.name}</h2>
                    <p className="mt-1.5 text-sm text-slate-600">{f.description}</p>
                    {f.verifiedContact && (
                      <p className="mt-2 rounded bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-900">
                        Verified Contact: {f.verifiedContact}
                      </p>
                    )}
                    {f.accessibilityDetails && (
                      <p className="mt-2 text-xs text-slate-500">
                        Accessibility: {f.accessibilityDetails}
                      </p>
                    )}
                  </div>
                  <div className="mt-4 space-y-2.5 pt-3 border-t border-sand-100">
                    <LocationMapCard
                      name={f.name}
                      addressText={f.addressText}
                      latitude={f.latitude}
                      longitude={f.longitude}
                    />
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>Source: {f.sourceName || 'Directory'}</span>
                      <button
                        type="button"
                        onClick={() => setReportTarget(f)}
                        className="font-medium text-slate-600 hover:text-red-700"
                      >
                        Report issue
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
            <PaginationBar page={page} totalPages={data.totalPages} onPageChange={setPage} />
          </>
        )}
      </div>

      <ReportContentModal
        open={Boolean(reportTarget)}
        targetType="FACILITY"
        targetId={reportTarget ? String(reportTarget.id) : ''}
        targetLabel={reportTarget?.name || ''}
        onClose={() => setReportTarget(null)}
      />
    </div>
  );
}

// 6. ANNOUNCEMENTS PAGE
export function AnnouncementsPage() {
  const [category, setCategory] = useState<string>('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);
  const [reportTarget, setReportTarget] = useState<Announcement | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['announcements', q, category, page],
    queryFn: () =>
      apiRequest<PagedResponse<Announcement>>(
        `/announcements?q=${encodeURIComponent(q)}&category=${encodeURIComponent(category)}&page=${page}&size=8`
      ),
  });

  return (
    <div className="ys-container py-10">
      <h1 className="text-3xl font-extrabold text-navy-900">Public Advisories & Travel Guidance</h1>
      <p className="mt-1 max-w-3xl text-sm text-slate-600">
        Administrator-curated updates and preparation guidance. YatraSetu is an independent platform — always confirm official orders from government sources linked below each notice.
      </p>

      <div className="mt-6 flex flex-wrap gap-3">
        <input
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(0);
          }}
          placeholder="Search announcements..."
          className="ys-input max-w-sm"
        />
        <select
          value={category}
          aria-label="Filter announcement category"
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(0);
          }}
          className="ys-input max-w-xs"
        >
          <option value="">All Categories</option>
          {(Object.keys(ANNOUNCEMENT_CATEGORY_LABELS) as AnnouncementCategory[]).map((c) => (
            <option key={c} value={c}>
              {ANNOUNCEMENT_CATEGORY_LABELS[c]}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-6 space-y-4">
        {isLoading ? (
          <LoadingState />
        ) : !data || data.content.length === 0 ? (
          <EmptyStateCard
            title="No published announcements match your filter"
            description="Check back later or clear search filters."
          />
        ) : (
          <>
            {data.content.map((a) => (
              <article key={a.id} className="ys-card p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <VerificationBadge
                    status={a.verificationStatus}
                    sampleData={a.sampleData}
                    contentLanguage={a.contentLanguage}
                  />
                  <span className="rounded bg-sand-100 px-2.5 py-1 text-xs font-semibold text-navy-900">
                    {ANNOUNCEMENT_CATEGORY_LABELS[a.category]}
                  </span>
                </div>
                <h2 className="mt-3 text-xl font-bold text-navy-900">{a.title}</h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                  {a.content}
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-sand-100 pt-3 text-xs text-slate-500">
                  <span>
                    Source: <strong>{a.sourceName}</strong>
                    {a.sourceUrl && (
                      <>
                        {' '}
                        •{' '}
                        <a
                          href={a.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-saffron-700 underline"
                        >
                          Official Reference Link
                        </a>
                      </>
                    )}
                    {' '}• Last updated {new Date(a.updatedAt).toLocaleString()}
                  </span>
                  <button
                    type="button"
                    onClick={() => setReportTarget(a)}
                    className="font-medium text-slate-600 hover:text-red-700"
                  >
                    Report issue
                  </button>
                </div>
              </article>
            ))}
            <PaginationBar page={page} totalPages={data.totalPages} onPageChange={setPage} />
          </>
        )}
      </div>

      <ReportContentModal
        open={Boolean(reportTarget)}
        targetType="ANNOUNCEMENT"
        targetId={reportTarget ? String(reportTarget.id) : ''}
        targetLabel={reportTarget?.title || ''}
        onClose={() => setReportTarget(null)}
      />
    </div>
  );
}

// 7. FAQ PAGE
export function FaqPage() {
  const [q, setQ] = useState('');
  const { data, isLoading } = useQuery({
    queryKey: ['faqs', q],
    queryFn: () => apiRequest<FaqItem[]>(`/faqs?q=${encodeURIComponent(q)}`),
  });

  return (
    <div className="ys-container max-w-4xl py-10">
      <h1 className="text-3xl font-extrabold text-navy-900">Frequently Asked Questions</h1>
      <p className="mt-1 text-sm text-slate-600">
        Answers about group coordination, privacy, verification badges, and low-connectivity usage.
      </p>
      <div className="mt-5">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search questions..."
          className="ys-input max-w-md"
        />
      </div>
      <div className="mt-6 space-y-3">
        {isLoading ? (
          <LoadingState />
        ) : !data || data.length === 0 ? (
          <EmptyStateCard title="No FAQs matched your query" description="Try another keyword or contact us directly." />
        ) : (
          data.map((item) => (
            <div key={item.id} className="ys-card p-5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-saffron-700">
                {item.category}
              </span>
              <h2 className="mt-1 text-base font-bold text-navy-900">{item.question}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">{item.answer}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// 8. ABOUT PAGE
export function AboutPage() {
  return (
    <div className="ys-container max-w-4xl py-10 space-y-6">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-saffron-700">About the Platform</span>
        <h1 className="mt-1 text-3xl font-extrabold text-navy-900">YatraSetu — Your Journey, Connected.</h1>
      </div>
      <div className="ys-card p-6 space-y-4 text-sm leading-relaxed text-slate-700">
        <p>
          <strong>YatraSetu</strong> is a practical, free digital companion designed for families, friends,
          senior pilgrim groups, and solo visitors preparing for large Indian pilgrimages — starting with
          the <strong>Nashik–Trimbakeshwar Simhastha Kumbh Mela 2027</strong> and architected to support
          future pilgrimages across India without rebuilding the platform.
        </p>
        <p>
          <strong>Independent Status:</strong> YatraSetu is an independent software platform and has{' '}
          <strong>no affiliation with any central, state, municipal government body, police department, or temple trust</strong>.
          We never fabricate official bathing dates, crowd numbers, transport schedules, or room availability.
        </p>
        <h2 className="pt-2 text-base font-bold text-navy-900">How Verification Badges Work</h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li><strong>Public Source Verified:</strong> Checked against an cited public/official reference with a recorded verification timestamp.</li>
          <li><strong>Admin Reviewed:</strong> Reviewed by platform maintainers for general accuracy.</li>
          <li><strong>User-Submitted (Unverified):</strong> Community-contributed note awaiting official confirmation.</li>
          <li><strong>Sample / Unverified:</strong> Clearly labeled seed entries used during setup that administrators replace prior to public launch.</li>
        </ul>
      </div>
    </div>
  );
}

// 9. CONTACT & FEEDBACK PAGE
const feedbackSchema = z.object({
  name: z.string().max(120).optional(),
  email: z.string().email('Enter a valid email').or(z.literal('')).optional(),
  category: z.enum(['GENERAL_FEEDBACK', 'BUG_REPORT', 'FEATURE_REQUEST', 'ACCESSIBILITY', 'USABILITY']),
  subject: z.string().min(3, 'Subject must be at least 3 characters').max(200),
  message: z.string().min(10, 'Message must be at least 10 characters').max(3000),
});

type FeedbackFormValues = z.infer<typeof feedbackSchema>;

export function ContactFeedbackPage() {
  const { pushToast } = useToast();
  const [reportModalOpen, setReportModalOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FeedbackFormValues>({
    resolver: zodResolver(feedbackSchema),
    defaultValues: {
      category: 'GENERAL_FEEDBACK',
      name: '',
      email: '',
      subject: '',
      message: '',
    },
  });

  const onSubmit = async (values: FeedbackFormValues) => {
    try {
      await apiRequest('/feedback', {
        method: 'POST',
        body: JSON.stringify({
          ...values,
          email: values.email || null,
          pagePath: '/contact',
        }),
      });
      pushToast('success', 'Thank you! Your feedback has been saved for administrator review.');
      reset();
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Could not save feedback.');
    }
  };

  return (
    <div className="ys-container max-w-4xl py-10">
      <h1 className="text-3xl font-extrabold text-navy-900">Contact, Feedback & Issue Reporting</h1>
      <p className="mt-1 text-sm text-slate-600">
        Share usability suggestions, accessibility needs, or report inaccurate directory entries directly to platform administrators.
      </p>

      <div className="mt-6 grid gap-6 md:grid-cols-12">
        <form onSubmit={handleSubmit(onSubmit)} className="ys-card space-y-4 p-6 md:col-span-8" noValidate>
          <h2 className="text-lg font-bold text-navy-900">Send Product Feedback</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="fb-name" className="ys-label">Your Name (Optional)</label>
              <input id="fb-name" {...register('name')} className="ys-input" placeholder="e.g., Sunita Kulkarni" />
            </div>
            <div>
              <label htmlFor="fb-email" className="ys-label">Email (Optional)</label>
              <input id="fb-email" type="email" {...register('email')} className="ys-input" placeholder="you@example.org" />
              {errors.email && <p className="ys-error">{errors.email.message}</p>}
            </div>
          </div>
          <div>
            <label htmlFor="fb-category" className="ys-label">Topic</label>
            <select id="fb-category" {...register('category')} className="ys-input">
              <option value="GENERAL_FEEDBACK">General Feedback</option>
              <option value="USABILITY">Mobile / Group Usability</option>
              <option value="ACCESSIBILITY">Senior / Accessibility Improvement</option>
              <option value="FEATURE_REQUEST">Feature Suggestion</option>
              <option value="BUG_REPORT">Bug Report</option>
            </select>
          </div>
          <div>
            <label htmlFor="fb-subject" className="ys-label">Subject *</label>
            <input id="fb-subject" {...register('subject')} className="ys-input" placeholder="Short summary" />
            {errors.subject && <p className="ys-error">{errors.subject.message}</p>}
          </div>
          <div>
            <label htmlFor="fb-message" className="ys-label">Message *</label>
            <textarea id="fb-message" rows={4} {...register('message')} className="ys-input" placeholder="How can we make YatraSetu more helpful?" />
            {errors.message && <p className="ys-error">{errors.message.message}</p>}
          </div>
          <button type="submit" disabled={isSubmitting} className="ys-btn-primary">
            {isSubmitting ? 'Submitting...' : 'Submit Feedback'}
          </button>
        </form>

        <div className="space-y-4 md:col-span-4">
          <div className="ys-card p-5">
            <h2 className="text-base font-bold text-navy-900">Spot an inaccurate listing?</h2>
            <p className="mt-1 text-xs text-slate-600">
              Flag outdated coordinates, incorrect station notes, or unverified text directly into the moderation queue.
            </p>
            <button
              type="button"
              onClick={() => setReportModalOpen(true)}
              className="ys-btn-secondary mt-4 w-full"
            >
              <Flag className="h-4 w-4 text-saffron-600" />
              Report Inaccurate Information
            </button>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-xs text-amber-950">
            <strong>Emergency Notice:</strong> This form is monitored asynchronously by platform maintainers and is NOT an emergency dispatch channel. For urgent police, fire, or medical help in India, call <strong>112</strong> immediately.
          </div>
        </div>
      </div>

      <ReportContentModal
        open={reportModalOpen}
        targetType="OTHER"
        targetId="general-directory"
        targetLabel="General Platform Content Report"
        onClose={() => setReportModalOpen(false)}
      />
    </div>
  );
}

// 10. PRIVACY POLICY PAGE
// export function PrivacyPolicyPage() {
//   return (
//     <div className="ys-container max-w-4xl py-10">
//       <div className="ys-card p-6 sm:p-8 space-y-4 text-sm leading-relaxed text-slate-700">
//         <span className="text-xs font-bold uppercase tracking-wider text-saffron-700">Review Draft — Update Organization Details Before Launch</span>
//         <h1 className="text-3xl font-extrabold text-navy-900">Privacy Policy</h1>
//         <p><strong>Effective Date:</strong> Pre-Launch Configuration Template</p>
//         <h2 className="text-base font-bold text-navy-900">1. Data Minimization</h2>
//         <p>
//           YatraSetu collects only the minimum information required to operate your account and coordinate private pilgrimage groups: display name, email address, bcrypt-hashed password, language preference, and optional travel preparation notes you choose to enter.
//         </p>
//         <h2 className="text-base font-bold text-navy-900">2. Protection of Minors</h2>
//         <p>
//           YatraSetu does not require names, phone numbers, ages, or identity details of accompanying children. Group organizers track family headcount using anonymous numeric counts only.
//         </p>
//         <h2 className="text-base font-bold text-navy-900">3. Private Group Access & Optional Contact Sharing</h2>
//         <p>
//           Private groups are accessible only to invited participants. Your optional phone number is hidden unless you explicitly enable organizer sharing in your profile settings. Publicly shareable group summaries never include member emails, phone numbers, or invitation codes.
//         </p>
//         <h2 className="text-base font-bold text-navy-900">4. Location & Offline Caching</h2>
//         <p>
//           YatraSetu does not perform background or live GPS tracking. PWA caching stores only static assets and public directory pages; user-scoped offline checklist snapshots are wiped immediately upon sign-out.
//         </p>
//         <h2 className="text-base font-bold text-navy-900">5. Account Deletion</h2>
//         <p>
//           Signed-in users can permanently delete their account and scrub personal profile details at any time under <strong>Security & Account Settings</strong>.
//         </p>
//       </div>
//     </div>
//   );
// }


export function PrivacyPolicyPage() {
  return (
    <div className="ys-container max-w-4xl py-10">
      <div className="ys-card p-6 sm:p-8 space-y-5 text-sm leading-relaxed text-slate-700">

        <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
          Privacy & Data Protection
        </span>

        <h1 className="text-3xl font-extrabold text-navy-900">
          Privacy Policy
        </h1>

        <p>
          <strong>Last Updated:</strong> 30 December 2026
        </p>

        <p>
          Welcome to <strong>YatraSetu</strong> — Your Journey, Connected.
          YatraSetu is an independently developed digital platform designed
          to help individuals, families and pilgrimage groups plan journeys
          and coordinate their travel.
        </p>

        <p>
          YatraSetu is currently operated independently by an individual
          developer. It is not a government platform and is not affiliated
          with the Nashik–Trimbakeshwar Simhastha Kumbh Mela administration,
          any government department, police authority or temple trust.
        </p>

        <h2 className="text-base font-bold text-navy-900">
          1. Information We May Collect
        </h2>

        <p>
          Depending on the features you use, YatraSetu may collect or store:
        </p>

        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            Account information, such as your name, email address and
            password stored in protected, hashed form.
          </li>
          <li>
            Profile information, such as language preference and optional
            contact details.
          </li>
          <li>
            Travel planning information, including trip dates, destinations,
            group details, itineraries, checklists and meeting points.
          </li>
          <li>
            Optional information you enter in travel notes, emergency
            preparation notes or accessibility-related fields.
          </li>
          <li>
            Feedback, bug reports and messages submitted through the
            platform.
          </li>
          <li>
            Technical information that may be processed by our hosting
            providers, such as IP addresses, request logs and browser
            information.
          </li>
        </ul>

        <p>
          Please avoid entering unnecessary sensitive personal information.
          Do not enter passwords, financial details, identity document
          numbers or detailed medical records into travel notes.
        </p>

        <h2 className="text-base font-bold text-navy-900">
          2. How We Use Your Information
        </h2>

        <p>
          Information is used to provide and maintain YatraSetu features,
          including:
        </p>

        <ul className="list-disc pl-5 space-y-1.5">
          <li>Creating and managing user accounts.</li>
          <li>Supporting private group coordination and invitations.</li>
          <li>Saving travel plans, itineraries and checklists.</li>
          <li>Displaying information you choose to share with group members.</li>
          <li>Responding to support requests and user feedback.</li>
          <li>Maintaining platform security and investigating misuse.</li>
          <li>Improving the reliability and usability of the platform.</li>
        </ul>

        <h2 className="text-base font-bold text-navy-900">
          3. Private Groups and Shared Information
        </h2>

        <p>
          Information added to a private group may be visible to its
          authorized members, depending on their group permissions and
          the features being used.
        </p>

        <p>
          If you use a public group-sharing feature, the information
          displayed in that shared summary may be accessible to anyone
          who has the sharing link. Do not include private information
          in content intended for public sharing.
        </p>

        <p>
          Keep your group invitation links and codes private. Only share
          them with people you intend to invite.
        </p>

        <h2 className="text-base font-bold text-navy-900">
          4. Children's Information
        </h2>

        <p>
          YatraSetu is intended for use by adults and does not need
          children's names, identity documents or personal contact
          information to coordinate family travel. Where possible,
          use general headcounts instead of entering children's
          personal information.
        </p>

        <p>
          Parents and guardians should avoid submitting children's
          personal information through optional notes or feedback.
        </p>

        <h2 className="text-base font-bold text-navy-900">
          5. Location Information
        </h2>

        <p>
          YatraSetu provides destination information, maps and meeting
          point features. We do not intend to continuously track your
          real-time physical location or perform background GPS tracking.
          If a third-party mapping service is opened, its own privacy
          policy and practices may apply.
        </p>

        <h2 className="text-base font-bold text-navy-900">
          6. Cookies, Local Storage and Offline Features
        </h2>

        <p>
          The application may use browser storage, authentication cookies
          and service-worker caching to support login sessions, application
          functionality and offline access to selected content.
        </p>

        <p>
          Information stored by your browser may remain on your device
          until it expires or is cleared. Signing out, clearing browser
          data or uninstalling the application may affect locally stored
          information.
        </p>

        <h2 className="text-base font-bold text-navy-900">
          7. Third-Party Services
        </h2>

        <p>
          YatraSetu may rely on third-party infrastructure providers,
          such as hosting, database, mapping or email services, to
          operate the platform.
        </p>

        <p>
          Such providers may process information necessary to deliver
          their services under their own terms and privacy policies.
          We do not sell users' personal information.
        </p>

        <h2 className="text-base font-bold text-navy-900">
          8. Advertising and Future Services
        </h2>

        <p>
          YatraSetu's core features are currently intended to be available
          free of charge. We may explore clearly identified advertising,
          sponsorships or additional services in the future.
        </p>

        <p>
          If new services introduce additional personal-data processing,
          this Privacy Policy will be updated before those changes are
          introduced, where required.
        </p>

        <h2 className="text-base font-bold text-navy-900">
          9. Data Security and Retention
        </h2>

        <p>
          Reasonable technical and organizational measures are intended
          to protect information against unauthorized access, loss,
          misuse or disclosure.
        </p>

        <p>
          No online platform can guarantee absolute security. Information
          may be retained for as long as necessary to operate the service,
          meet applicable legal requirements, resolve disputes or protect
          platform security.
        </p>

        <h2 className="text-base font-bold text-navy-900">
          10. Your Privacy Requests
        </h2>

        <p>
          You may contact the platform operator to request access to,
          correction of or deletion of your personal information, or
          to raise a privacy concern.
        </p>

        <p>
          Some account-management options may also be available through
          your account settings. Requests will be reviewed and handled
          subject to applicable law and legitimate retention requirements.
        </p>

        <h2 className="text-base font-bold text-navy-900">
          11. Changes to This Policy
        </h2>

        <p>
          This Privacy Policy may be updated as YatraSetu develops,
          introduces new features or changes its data practices.
          The latest version will be published on this page with
          an updated revision date.
        </p>

        <h2 className="text-base font-bold text-navy-900">
          12. Contact and Privacy Questions
        </h2>

        <p>
          For privacy questions, account-related requests or concerns
          about how your information is handled, contact the independent
          platform operator:
        </p>

        <div className="rounded-xl border border-sand-200 bg-sand-50 p-4">
          <p>
            <strong>Platform:</strong> YatraSetu
          </p>
          <p>
            <strong>Operator:</strong> Independent individual developer
          </p>
          <p>
            <strong>Email:</strong>{" "}
            <a
              href="mailto:yatrasetu.support@gmail.com"
              className="font-semibold text-saffron-700 underline"
            >
              yatrasetu.support@gmail.com
            </a>
          </p>
        </div>

      </div>
    </div>
  );
}


// 11. TERMS OF SERVICE PAGE
// export function TermsPage() {
//   return (
//     <div className="ys-container max-w-4xl py-10">
//       <div className="ys-card p-6 sm:p-8 space-y-4 text-sm leading-relaxed text-slate-700">
//         <span className="text-xs font-bold uppercase tracking-wider text-saffron-700">Review Draft — Update Legal Jurisdiction Before Launch</span>
//         <h1 className="text-3xl font-extrabold text-navy-900">Terms of Service</h1>
//         <h2 className="text-base font-bold text-navy-900">1. Independent Non-Governmental Platform</h2>
//         <p>
//           YatraSetu is an independent coordination utility and does not represent any government authority, Kumbh Mela administration, railway board, or temple trust. Always follow on-ground instructions from civil authorities and police personnel.
//         </p>
//         <h2 className="text-base font-bold text-navy-900">2. Free Core Coordination</h2>
//         <p>
//           Core pilgrimage planning, checklists, public safety references, and group coordination are provided free of charge.
//         </p>
//         <h2 className="text-base font-bold text-navy-900">3. Acceptable Use</h2>
//         <p>
//           Users may not publish misleading emergency instructions, impersonate officials, scrape private accounts, or abuse group invitations. Administrators reserve the right to suspend groups or accounts violating public safety.
//         </p>
//       </div>
//     </div>
//   );
// }


export function TermsPage() {
  return (
    <div className="ys-container max-w-4xl py-10">
      <div className="ys-card p-6 sm:p-8 space-y-5 text-sm leading-relaxed text-slate-700">
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
          Terms & Conditions
        </span>

        <h1 className="text-3xl font-extrabold text-navy-900">
          Terms of Service
        </h1>

        <p><strong>Last Updated:</strong> 30 December 2026</p>

        <p>
          Welcome to <strong>YatraSetu — Your Journey, Connected.</strong>
          By accessing or using YatraSetu, you agree to these Terms of
          Service. Please read them before using the platform.
        </p>

        <h2 className="text-base font-bold text-navy-900">
          1. Independent Platform and No Government Affiliation
        </h2>
        <p>
          YatraSetu is an independently developed and operated digital
          platform. It is not an official government website or application
          and is not affiliated with the Nashik–Trimbakeshwar Simhastha
          Kumbh Mela administration, any government department, police
          authority, railway authority or temple trust.
        </p>

        <h2 className="text-base font-bold text-navy-900">
          2. Purpose of the Platform
        </h2>
        <p>
          YatraSetu provides digital tools to help users plan pilgrimage
          journeys, organize private groups, manage itineraries and
          checklists, coordinate meeting points and access available
          destination information.
        </p>

        <h2 className="text-base font-bold text-navy-900">
          3. Eligibility and Account Responsibility
        </h2>
        <p>
          You are responsible for providing accurate account information,
          maintaining the confidentiality of your login credentials and
          activities carried out through your account. Do not share your
          password or allow unauthorized access to your account.
        </p>

        <h2 className="text-base font-bold text-navy-900">
          4. Acceptable Use
        </h2>
        <p>You agree not to:</p>
        <ul className="list-disc pl-6 space-y-2">
          <li>Impersonate government officials, police personnel or other individuals.</li>
          <li>Publish false, misleading or unverified emergency instructions.</li>
          <li>Misuse group invitations, access another person's private information or attempt unauthorized access.</li>
          <li>Upload unlawful, abusive, threatening or harmful content.</li>
          <li>Disrupt the platform, misuse its services or attempt to compromise its security.</li>
        </ul>

        <h2 className="text-base font-bold text-navy-900">
          5. Travel Information and Safety
        </h2>
        <p>
          Information available on YatraSetu is provided for general
          planning and coordination purposes. Routes, facilities,
          transportation, accommodation, schedules and local arrangements
          may change. We do not guarantee that all information is complete,
          current or accurate.
        </p>
        <p>
          Users must independently verify important travel information and
          follow instructions issued by authorized local authorities.
          YatraSetu is not an emergency response or dispatch service.
          In India, call 112 for urgent emergency assistance.
        </p>

        <h2 className="text-base font-bold text-navy-900">
          6. Groups and Shared Content
        </h2>
        <p>
          Group organizers and members are responsible for the information
          they submit and share. Keep private invitation links and codes
          confidential. If you use a public sharing feature, information
          included in that shared summary may be accessible to people who
          have its link.
        </p>

        <h2 className="text-base font-bold text-navy-900">
          7. Availability and Changes
        </h2>
        <p>
          We aim to keep YatraSetu available and functional, but uninterrupted
          access cannot be guaranteed. Features may be modified, temporarily
          unavailable or discontinued for maintenance, security or other
          operational reasons.
        </p>

        <h2 className="text-base font-bold text-navy-900">
          8. Free Features and Future Services
        </h2>
        <p>
          Core platform features are currently intended to be available
          free of charge. We may introduce clearly identified advertisements,
          sponsorships or additional services in the future. Any applicable
          charges will be communicated before a paid service is used.
        </p>

        <h2 className="text-base font-bold text-navy-900">
          9. Intellectual Property
        </h2>
        <p>
          The YatraSetu name, branding, platform design and original
          platform content belong to their respective owners. You may not
          copy, reproduce or commercially exploit platform materials
          without appropriate permission. You retain responsibility for
          content you submit and must have the right to share it.
        </p>

        <h2 className="text-base font-bold text-navy-900">
          10. Limitation of Responsibility
        </h2>
        <p>
          To the extent permitted by applicable law, YatraSetu and its
          independent operator are not responsible for travel disruptions,
          third-party services, inaccurate user-submitted information or
          decisions made solely on the basis of information displayed
          through the platform. Nothing in these terms excludes liability
          that cannot legally be excluded.
        </p>

        <h2 className="text-base font-bold text-navy-900">
          11. Suspension and Termination
        </h2>
        <p>
          Access may be restricted or suspended where necessary to protect
          users, platform security or the integrity of the service,
          including in cases of misuse or violation of these terms.
        </p>

        <h2 className="text-base font-bold text-navy-900">
          12. Privacy
        </h2>
        <p>
          Your use of personal information is described in our Privacy
          Policy. By using YatraSetu, you acknowledge that you should
          review that policy before submitting personal information.
        </p>

        <h2 className="text-base font-bold text-navy-900">
          13. Applicable Law
        </h2>
        <p>
          These terms are intended to be governed by the applicable laws
          of India, subject to applicable legal requirements and the
          jurisdiction of competent courts.
        </p>

        <h2 className="text-base font-bold text-navy-900">
          14. Changes to These Terms
        </h2>
        <p>
          These terms may be updated as the platform develops. The latest
          version and revision date will be published on this page.
          Continued use after an update will be subject to applicable law.
        </p>

        <h2 className="text-base font-bold text-navy-900">
          15. Contact
        </h2>
        <p>
          For questions about these terms, contact the independent
          YatraSetu operator:
        </p>
        <p>
          <strong>Email:</strong>{" "}
          <a
            href="mailto:yatrasetu.support@gmail.com"
            className="font-semibold text-emerald-700 underline"
          >
            yatrasetu.support@gmail.com
          </a>
        </p>
      </div>
    </div>
  );
}


// 12. PUBLIC SANITIZED SHAREABLE GROUP SUMMARY PAGE
export function PublicSharedGroupPage() {
  const { shareSlug } = useParams<{ shareSlug: string }>();
  const { data, isLoading, error } = useQuery({
    queryKey: ['publicSharedGroup', shareSlug],
    queryFn: () => apiRequest<PublicSharedGroupSummary>(`/public/shared-groups/${encodeURIComponent(shareSlug || '')}`),
    enabled: Boolean(shareSlug),
  });

  if (isLoading) return <LoadingState message="Loading shared group summary..." />;
  if (error || !data) {
    return (
      <div className="ys-container max-w-2xl py-14">
        <EmptyStateCard
          title="Shared summary unavailable"
          description="This link may have been disabled or rotated by the group organizer."
          action={<Link to="/" className="ys-btn-primary">Go to YatraSetu Home</Link>}
        />
      </div>
    );
  }

  return (
    <div className="ys-container max-w-4xl py-10 space-y-6">
      <div className="ys-card p-6 sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-saffron-50 px-3 py-1 text-xs font-semibold text-saffron-800">
          <Info className="h-3.5 w-3.5" /> Read-Only Shared Pilgrimage Summary (Privacy Protected)
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-navy-900 sm:text-3xl">{data.groupName}</h1>
        <p className="mt-1 text-sm font-medium text-slate-600">
          Destination: <strong>{data.destinationLabel}</strong> • {data.arrivalDate} to {data.departureDate} • Confirmed travelers: {data.confirmedParticipantCount}
        </p>
        {data.description && <p className="mt-3 text-sm text-slate-700">{data.description}</p>}
        {data.travelNotes && (
          <div className="mt-4 rounded-xl bg-sand-50 p-4 text-sm text-slate-700">
            <strong>Travel Notes:</strong> {data.travelNotes}
          </div>
        )}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="ys-card p-6">
          <h2 className="text-lg font-bold text-navy-900">Planned Schedule</h2>
          {data.itinerary.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">No schedule items listed yet.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {data.itinerary.map((item, idx) => (
                <div key={idx} className="rounded-lg border border-sand-200 p-3.5">
                  <div className="text-xs font-semibold text-saffron-700">
                    {item.activityDate} {item.startTime ? `• ${item.startTime.slice(0, 5)}` : ''}
                  </div>
                  <div className="font-bold text-navy-900 text-sm">{item.title}</div>
                  <div className="text-xs text-slate-600">{item.locationName}</div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="ys-card p-6">
          <h2 className="text-lg font-bold text-navy-900">Designated Meeting Points</h2>
          {data.meetingPoints.length === 0 ? (
            <p className="mt-2 text-sm text-slate-500">No meeting points published yet.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {data.meetingPoints.map((mp, idx) => (
                <div key={idx} className="space-y-2 rounded-lg border border-sand-200 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-navy-900">{mp.name}</span>
                    {mp.fallbackPoint && (
                      <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                        Fallback Point
                      </span>
                    )}
                  </div>
                  {mp.instructions && <p className="text-xs text-slate-600">{mp.instructions}</p>}
                  <LocationMapCard
                    name={mp.name}
                    addressText={mp.addressText}
                    latitude={mp.latitude}
                    longitude={mp.longitude}
                  />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

// 13. 404 NOT FOUND PAGE
export function NotFoundPage() {
  return (
    <div className="ys-container flex flex-col items-center justify-center py-20 text-center">
      <span className="rounded-full bg-saffron-100 px-3 py-1 text-xs font-bold text-saffron-800">
        404 — Page Not Found
      </span>
      <h1 className="mt-4 text-3xl font-extrabold text-navy-900">
        We couldn’t find that route on YatraSetu
      </h1>
      <p className="mt-2 max-w-md text-sm text-slate-600">
        The link may be outdated or mistyped. Return to your dashboard or explore the public directory below.
      </p>
      <div className="mt-6 flex gap-3">
        <Link to="/" className="ys-btn-primary">Back to Home</Link>
        <Link to="/explore" className="ys-btn-secondary">Explore Destinations</Link>
      </div>
    </div>
  );
}
