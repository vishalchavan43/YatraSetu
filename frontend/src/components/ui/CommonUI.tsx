import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Flag,
  Globe2,
  Info,
  Loader2,
  MapPin,
  Navigation,
  ShieldCheck,
} from 'lucide-react';
import { buildMapLinks } from '../../lib/mapProvider';
import { apiRequest } from '../../api/client';
import { ReportReason, ReportTargetType, VerificationStatus } from '../../types/api';
import { useI18n } from '../../i18n/I18nContext';
import { useToast } from '../../context/ToastContext';

export function YatraSetuLogo({ compact = false }: { compact?: boolean }) {
  const { t } = useI18n();
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg
        width="36"
        height="36"
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="shrink-0 rounded-lg shadow-sm"
      >
        <rect width="64" height="64" rx="14" fill="#0f2137" />
        <polygon points="32,10 36.5,15.5 32,21 27.5,15.5" fill="#e07222" />
        <path
          d="M10 28H54V33H49V42H43V37.5C43 35 41 33 38.5 33C36 33 34 35 34 37.5V42H30V37.5C30 35 28 33 25.5 33C23 33 21 35 21 37.5V42H15V33H10V28Z"
          fill="#e07222"
        />
        <path
          d="M12 49C17 46.5 21 51.5 26 49C31 46.5 35 51.5 40 49C45 46.5 49 51.5 52 49"
          stroke="#fcfaf7"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
      {!compact && (
        <span className="flex flex-col text-left leading-tight">
          <span className="text-base font-bold tracking-tight text-navy-900">YatraSetu</span>
          <span className="text-[11px] font-medium text-slate-500">{t.brand.tagline}</span>
        </span>
      )}
    </span>
  );
}

export function VerificationBadge({
  status,
  sampleData,
  contentLanguage,
}: {
  status: VerificationStatus;
  sampleData?: boolean;
  contentLanguage?: string;
}) {
  const { t, language } = useI18n();

  const badge = (() => {
    switch (status) {
      case 'PUBLIC_SOURCE_VERIFIED':
        return {
          cls: 'border-emerald-200 bg-emerald-50 text-emerald-800',
          icon: <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />,
          label: t.common.verifiedPublic,
        };
      case 'ADMIN_REVIEWED':
        return {
          cls: 'border-sky-200 bg-sky-50 text-sky-900',
          icon: <CheckCircle2 className="h-3.5 w-3.5 text-sky-700" />,
          label: t.common.verifiedAdmin,
        };
      case 'COMMUNITY_SUBMITTED':
        return {
          cls: 'border-amber-200 bg-amber-50 text-amber-900',
          icon: <AlertTriangle className="h-3.5 w-3.5 text-amber-700" />,
          label: t.common.verifiedCommunity,
        };
      default:
        return {
          cls: 'border-slate-300 border-dashed bg-slate-50 text-slate-700',
          icon: <Info className="h-3.5 w-3.5 text-slate-600" />,
          label: t.common.verifiedSample,
        };
    }
  })();

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${badge.cls}`}>
        {badge.icon}
        {badge.label}
      </span>
      {sampleData && (
        <span className="inline-flex items-center rounded-full bg-amber-100/80 px-2.5 py-0.5 text-[11px] font-medium text-amber-900">
          Sample Data
        </span>
      )}
      {contentLanguage && contentLanguage !== language && (
        <span className="inline-flex items-center gap-1 rounded-full border border-sand-300 bg-sand-100 px-2 py-0.5 text-[11px] text-slate-600">
          <Globe2 className="h-3 w-3" />
          {t.common.contentLangNote} {contentLanguage.toUpperCase()}
        </span>
      )}
    </div>
  );
}

export function LocationMapCard({
  name,
  addressText,
  latitude,
  longitude,
  showEmbed = false,
}: {
  name: string;
  addressText?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  showEmbed?: boolean;
}) {
  const { t } = useI18n();
  const map = buildMapLinks({ name, addressText, latitude, longitude });

  return (
    <div className="space-y-3 rounded-xl border border-sand-200 bg-sand-50/70 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-2 text-sm text-slate-700">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-saffron-600" />
          <div>
            <p className="font-medium text-navy-900">{addressText || name}</p>
            {map.hasCoordinates && (
              <p className="text-xs text-slate-500">
                Coordinates: {Number(latitude).toFixed(5)}, {Number(longitude).toFixed(5)} ({map.providerLabel})
              </p>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {map.viewMapUrl && (
            <a
              href={map.viewMapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="ys-btn-secondary !px-3 !py-1.5 !text-xs"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              {t.common.openMap}
            </a>
          )}
          {map.directionsUrl && (
            <a
              href={map.directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="ys-btn-primary !px-3 !py-1.5 !text-xs"
            >
              <Navigation className="h-3.5 w-3.5" />
              {t.common.getDirections}
            </a>
          )}
        </div>
      </div>

      {showEmbed && map.embedIframeUrl && (
        <div className="overflow-hidden rounded-lg border border-sand-200 bg-white">
          <iframe
            title={`Map for ${name}`}
            src={map.embedIframeUrl}
            loading="lazy"
            className="h-56 w-full border-0"
          />
        </div>
      )}
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  danger = true,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 p-4"
    >
      <div className="ys-card w-full max-w-md p-6 shadow-xl">
        <h3 id="confirm-dialog-title" className="text-lg font-bold text-navy-900">
          {title}
        </h3>
        <p className="mt-2 text-sm text-slate-600">{description}</p>
        <div className="mt-6 flex justify-end gap-2.5">
          <button type="button" onClick={onCancel} className="ys-btn-secondary">
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={danger ? 'ys-btn-danger !bg-red-600 !text-white hover:!bg-red-700' : 'ys-btn-primary'}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ReportContentModal({
  open,
  targetType,
  targetId,
  targetLabel,
  onClose,
}: {
  open: boolean;
  targetType: ReportTargetType;
  targetId: string;
  targetLabel: string;
  onClose: () => void;
}) {
  const { pushToast } = useToast();
  const [reason, setReason] = useState<ReportReason>('INACCURATE_INFORMATION');
  const [details, setDetails] = useState('');
  const [reporterEmail, setReporterEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (details.trim().length < 10) {
      pushToast('error', 'Please describe what needs correction (at least 10 characters).');
      return;
    }
    setSubmitting(true);
    try {
      await apiRequest('/reports', {
        method: 'POST',
        body: JSON.stringify({
          reporterEmail: reporterEmail.trim() || null,
          targetType,
          targetId,
          targetLabel,
          reason,
          details: details.trim(),
        }),
      });
      pushToast('success', 'Thank you — your report was saved for administrator review.');
      setDetails('');
      onClose();
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Unable to submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 p-4"
    >
      <div className="ys-card w-full max-w-lg p-6 shadow-xl">
        <div className="flex items-center gap-2 text-navy-900">
          <Flag className="h-5 w-5 text-saffron-600" />
          <h3 id="report-modal-title" className="text-lg font-bold">
            Report Inaccurate or Outdated Information
          </h3>
        </div>
        <p className="mt-1 text-xs text-slate-500">Item: {targetLabel}</p>
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="ys-label" htmlFor="report-reason">
              Issue Category
            </label>
            <select
              id="report-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value as ReportReason)}
              className="ys-input"
            >
              <option value="INACCURATE_INFORMATION">Inaccurate location or details</option>
              <option value="OUTDATED_DETAILS">Outdated information</option>
              <option value="SAFETY_CONCERN">Safety concern</option>
              <option value="PRIVACY_CONCERN">Privacy concern</option>
              <option value="SPAM_OR_MISUSE">Spam or misuse</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
          <div>
            <label className="ys-label" htmlFor="report-details">
              What should be corrected or verified?
            </label>
            <textarea
              id="report-details"
              rows={3}
              required
              minLength={10}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Share specific details or an official source link so an administrator can verify..."
              className="ys-input"
            />
          </div>
          <div>
            <label className="ys-label" htmlFor="report-email">
              Optional Contact Email (if signed out)
            </label>
            <input
              id="report-email"
              type="email"
              value={reporterEmail}
              onChange={(e) => setReporterEmail(e.target.value)}
              placeholder="name@example.org"
              className="ys-input"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="ys-btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="ys-btn-primary">
              {submitting ? 'Submitting...' : 'Submit Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function LoadingState({ message = 'Loading...' }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 text-slate-600">
      <Loader2 className="h-7 w-7 animate-spin text-saffron-600" />
      <p className="mt-2.5 text-sm font-medium">{message}</p>
    </div>
  );
}

export function EmptyStateCard({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="ys-card flex flex-col items-center px-6 py-12 text-center">
      <h3 className="text-base font-semibold text-navy-900">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-slate-600">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorAlert({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span>{message}</span>
        {onRetry && (
          <button type="button" onClick={onRetry} className="ys-btn-secondary !px-3 !py-1 !text-xs">
            Retry
          </button>
        )}
      </div>
    </div>
  );
}

export function PaginationBar({
  page,
  totalPages,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  onPageChange: (nextPage: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className="mt-6 flex items-center justify-between border-t border-sand-200 pt-4 text-sm">
      <button
        type="button"
        disabled={page <= 0}
        onClick={() => onPageChange(page - 1)}
        className="ys-btn-secondary !py-1.5"
      >
        Previous
      </button>
      <span className="text-xs font-medium text-slate-600">
        Page {page + 1} of {totalPages}
      </span>
      <button
        type="button"
        disabled={page + 1 >= totalPages}
        onClick={() => onPageChange(page + 1)}
        className="ys-btn-secondary !py-1.5"
      >
        Next
      </button>
    </div>
  );
}

export class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-sand-50 p-6">
          <div className="ys-card max-w-md p-8 text-center">
            <AlertTriangle className="mx-auto h-10 w-10 text-saffron-600" />
            <h1 className="mt-4 text-xl font-bold text-navy-900">Something went wrong</h1>
            <p className="mt-2 text-sm text-slate-600">
              An unexpected error occurred while rendering this screen. Your saved data in YatraSetu remains safe.
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.href = '/';
              }}
              className="ys-btn-primary mt-6"
            >
              Return to Home
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
