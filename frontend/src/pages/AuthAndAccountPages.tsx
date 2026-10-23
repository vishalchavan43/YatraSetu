import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Bell, CheckCircle2, KeyRound, ShieldAlert, Trash2, UserCheck } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useI18n } from '../i18n/I18nContext';
import {
  ActiveSession,
  NotificationItem,
  NotificationPreferences,
  PagedResponse,
  PlatformStatus,
  SupportedLanguage,
  UserProfile,
} from '../types/api';
import { ConfirmDialog, EmptyStateCard, LoadingState, YatraSetuLogo } from '../components/ui/CommonUI';

// 14. LOGIN PAGE
const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});
type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const { login } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/dashboard';
  const [serverError, setServerError] = useState<string | null>(null);

  const { data: status } = useQuery({
    queryKey: ['platformStatus'],
    queryFn: () => apiRequest<PlatformStatus>('/meta/status'),
  });

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      await login(values.email, values.password);
      pushToast('success', 'Signed in successfully.');
      navigate(from, { replace: true });
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to sign in.');
    }
  };

  return (
    <div className="ys-container flex flex-col items-center py-12">
      <div className="ys-card w-full max-w-md p-6 sm:p-8">
        <YatraSetuLogo />
        <h1 className="mt-5 text-2xl font-extrabold text-navy-900">Sign in to YatraSetu</h1>
        <p className="mt-1 text-sm text-slate-600">
          Access your private pilgrimage groups, saved plans, and preparation checklists.
        </p>

        {serverError && (
          <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
          <div>
            <label htmlFor="login-email" className="ys-label">Email Address</label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              {...register('email')}
              className="ys-input"
              placeholder="pilgrim@example.org"
            />
            {errors.email && <p className="ys-error">{errors.email.message}</p>}
          </div>
          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="login-password" className="ys-label">Password</label>
              <Link to="/forgot-password" className="text-xs font-medium text-saffron-700 hover:underline">
                Forgot password?
              </Link>
            </div>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              {...register('password')}
              className="ys-input"
            />
            {errors.password && <p className="ys-error">{errors.password.message}</p>}
          </div>

          <button type="submit" disabled={isSubmitting} className="ys-btn-primary w-full">
            {isSubmitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-600">
          New to YatraSetu?{' '}
          <Link to="/register" className="font-semibold text-saffron-700 hover:underline">
            Create a free account
          </Link>
        </p>

        {status?.sampleDataSeeded && status.environment !== 'production' && (
          <div className="mt-6 rounded-xl border border-sand-200 bg-sand-50 p-3.5 text-xs text-slate-600">
            <p className="font-semibold text-navy-900">Development Sample Accounts (Disabled in Production):</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setValue('email', 'pilgrim.dev@yatrasetu.local');
                  setValue('password', 'DevPilgrim#2027!');
                }}
                className="rounded border border-sand-300 bg-white px-2 py-1 hover:bg-sand-100"
              >
                Fill Sample Pilgrim
              </button>
              <button
                type="button"
                onClick={() => {
                  setValue('email', 'organizer.dev@yatrasetu.local');
                  setValue('password', 'DevOrganizer#2027!');
                }}
                className="rounded border border-sand-300 bg-white px-2 py-1 hover:bg-sand-100"
              >
                Fill Sample Organizer
              </button>
              <button
                type="button"
                onClick={() => {
                  setValue('email', 'admin.dev@yatrasetu.local');
                  setValue('password', 'DevAdmin#Yatra2027!');
                }}
                className="rounded border border-sand-300 bg-white px-2 py-1 hover:bg-sand-100"
              >
                Fill Bootstrap Admin
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// 15. REGISTRATION PAGE
const registerSchema = z.object({
  displayName: z.string().min(2, 'Display name must be at least 2 characters').max(120),
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  preferredLanguage: z.enum(['en', 'hi', 'mr']),
  createStarterChecklist: z.boolean(),
});
type RegisterFormValues = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const { register: registerAccount } = useAuth();
  const { language } = useI18n();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      displayName: '',
      email: '',
      password: '',
      preferredLanguage: language,
      createStarterChecklist: true,
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    try {
      await registerAccount(values);
      pushToast('success', 'Welcome to YatraSetu! Your account is ready.');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Registration failed.');
    }
  };

  return (
    <div className="ys-container flex flex-col items-center py-12">
      <div className="ys-card w-full max-w-md p-6 sm:p-8">
        <YatraSetuLogo />
        <h1 className="mt-5 text-2xl font-extrabold text-navy-900">Create your free account</h1>
        <p className="mt-1 text-sm text-slate-600">
          Coordinate private pilgrimage groups, save plans, and track preparation checklists.
        </p>

        {serverError && (
          <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
          <div>
            <label htmlFor="reg-name" className="ys-label">Display Name *</label>
            <input
              id="reg-name"
              {...register('displayName')}
              className="ys-input"
              placeholder="e.g., Ananya Deshpande"
            />
            {errors.displayName && <p className="ys-error">{errors.displayName.message}</p>}
          </div>

          <div>
            <label htmlFor="reg-email" className="ys-label">Email Address *</label>
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              {...register('email')}
              className="ys-input"
              placeholder="ananya@example.org"
            />
            {errors.email && <p className="ys-error">{errors.email.message}</p>}
          </div>

          <div>
            <label htmlFor="reg-password" className="ys-label">Password (minimum 8 characters) *</label>
            <input
              id="reg-password"
              type="password"
              autoComplete="new-password"
              {...register('password')}
              className="ys-input"
            />
            {errors.password && <p className="ys-error">{errors.password.message}</p>}
          </div>

          <div>
            <label htmlFor="reg-lang" className="ys-label">Preferred Interface Language</label>
            <select id="reg-lang" {...register('preferredLanguage')} className="ys-input">
              <option value="en">English</option>
              <option value="hi">हिन्दी (Hindi)</option>
              <option value="mr">मराठी (Marathi)</option>
            </select>
          </div>

          <label className="flex items-start gap-2.5 text-xs text-slate-700">
            <input
              type="checkbox"
              {...register('createStarterChecklist')}
              className="mt-0.5 rounded border-slate-300 text-saffron-600"
            />
            <span>Add sample travel preparation checklist items to get started faster</span>
          </label>

          <button type="submit" disabled={isSubmitting} className="ys-btn-primary w-full">
            {isSubmitting ? 'Creating account...' : 'Create Free Account'}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-saffron-700 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

// 16 & 17. FORGOT PASSWORD & RESET PASSWORD PAGES
export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [result, setResult] = useState<{
    message: string;
    emailDeliveryMode: string;
    devResetToken?: string | null;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const { pushToast } = useToast();

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiRequest<{
        message: string;
        emailDeliveryMode: string;
        devResetToken?: string | null;
      }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setResult(res);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="ys-container flex flex-col items-center py-12">
      <div className="ys-card w-full max-w-md p-6 sm:p-8">
        <h1 className="text-2xl font-extrabold text-navy-900">Reset your password</h1>
        <p className="mt-1 text-sm text-slate-600">
          Enter your registered email address to request a time-limited reset link.
        </p>
        {result ? (
          <div className="mt-5 space-y-3 rounded-xl border border-sand-200 bg-sand-50 p-4 text-xs text-slate-700">
            <p className="font-semibold text-navy-900">{result.message}</p>
            {result.emailDeliveryMode !== 'SMTP_CONFIGURED' && (
              <p className="text-amber-900">
                <strong>Email configuration note:</strong> Outbound SMTP is not configured in this environment (
                <code>YATRASETU_MAIL_ENABLED=false</code>), so no external email was sent.
              </p>
            )}
            {result.devResetToken && (
              <div className="rounded bg-white p-2.5 border border-sand-300">
                <p className="font-semibold">Development Reset Link:</p>
                <Link
                  to={`/reset-password?token=${encodeURIComponent(result.devResetToken)}`}
                  className="text-saffron-700 underline break-all"
                >
                  Continue to Password Reset Form →
                </Link>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={onSubmit} className="mt-5 space-y-4">
            <div>
              <label htmlFor="fp-email" className="ys-label">Email Address</label>
              <input
                id="fp-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="ys-input"
              />
            </div>
            <button type="submit" disabled={submitting} className="ys-btn-primary w-full">
              {submitting ? 'Submitting...' : 'Request Reset Instructions'}
            </button>
          </form>
        )}
        <div className="mt-5 text-center text-xs">
          <Link to="/login" className="font-semibold text-saffron-700 hover:underline">
            ← Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const [token, setToken] = useState(params.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      pushToast('error', 'New password must be at least 8 characters.');
      return;
    }
    setSubmitting(true);
    try {
      await apiRequest('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, newPassword }),
      });
      pushToast('success', 'Password reset complete. Sign in with your new password.');
      navigate('/login');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Invalid or expired reset token.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="ys-container flex flex-col items-center py-12">
      <div className="ys-card w-full max-w-md p-6 sm:p-8">
        <h1 className="text-2xl font-extrabold text-navy-900">Choose a new password</h1>
        <form onSubmit={onSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="rp-token" className="ys-label">Reset Token</label>
            <input
              id="rp-token"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              className="ys-input"
            />
          </div>
          <div>
            <label htmlFor="rp-pass" className="ys-label">New Password (min 8 chars)</label>
            <input
              id="rp-pass"
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="ys-input"
            />
          </div>
          <button type="submit" disabled={submitting} className="ys-btn-primary w-full">
            {submitting ? 'Updating...' : 'Save New Password'}
          </button>
        </form>
      </div>
    </div>
  );
}

// 18. VERIFY EMAIL PAGE
export function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const { refreshUser } = useAuth();
  const [state, setState] = useState<'loading' | 'ok' | 'err'>('loading');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (!token) {
      setState('err');
      setMsg('Missing verification token.');
      return;
    }
    apiRequest('/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ token }),
    })
      .then(() => {
        refreshUser();
        setState('ok');
        setMsg('Your email address has been verified.');
      })
      .catch((err) => {
        setState('err');
        setMsg(err instanceof Error ? err.message : 'Verification failed.');
      });
  }, [token, refreshUser]);

  return (
    <div className="ys-container max-w-md py-16 text-center">
      <div className="ys-card p-8">
        {state === 'loading' ? (
          <LoadingState message="Verifying token..." />
        ) : (
          <>
            <h1 className="text-xl font-bold text-navy-900">
              {state === 'ok' ? 'Email Verified' : 'Verification Issue'}
            </h1>
            <p className="mt-2 text-sm text-slate-600">{msg}</p>
            <Link to="/dashboard" className="ys-btn-primary mt-6">
              Continue to Dashboard
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

// 19. NOTIFICATIONS PAGE
export function NotificationsPage() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const [unreadOnly, setUnreadOnly] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['notifications', unreadOnly],
    queryFn: () =>
      apiRequest<PagedResponse<NotificationItem>>(`/notifications?unreadOnly=${unreadOnly}&size=30`),
  });

  const { data: prefs } = useQuery({
    queryKey: ['notificationPrefs'],
    queryFn: () => apiRequest<NotificationPreferences>('/notifications/preferences'),
  });

  const markAllMutation = useMutation({
    mutationFn: () => apiRequest('/notifications/read-all', { method: 'POST' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['unreadNotifications'] });
      pushToast('success', 'All notifications marked as read.');
    },
  });

  const togglePrefMutation = useMutation({
    mutationFn: (next: NotificationPreferences) =>
      apiRequest<NotificationPreferences>('/notifications/preferences', {
        method: 'PUT',
        body: JSON.stringify(next),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notificationPrefs'] });
      pushToast('success', 'Notification preferences saved.');
    },
  });

  return (
    <div className="ys-container py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Notifications & Preferences</h1>
          <p className="text-sm text-slate-600">
            Updates from your pilgrimage groups, join requests, itinerary edits, and assigned tasks.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setUnreadOnly((p) => !p)}
            className="ys-btn-secondary !py-2 !text-xs"
          >
            {unreadOnly ? 'Show All' : 'Unread Only'}
          </button>
          <button
            type="button"
            onClick={() => markAllMutation.mutate()}
            className="ys-btn-primary !py-2 !text-xs"
          >
            Mark All Read
          </button>
        </div>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-8">
          {isLoading ? (
            <LoadingState />
          ) : !data || data.content.length === 0 ? (
            <EmptyStateCard
              title="You’re all caught up"
              description="Group invitations, itinerary updates, and task assignments will appear here."
            />
          ) : (
            data.content.map((n) => (
              <div
                key={n.id}
                className={`ys-card p-4 transition ${!n.readAt ? 'border-l-4 border-l-saffron-600' : 'opacity-80'}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-bold text-navy-900">{n.title}</h2>
                    <p className="mt-1 text-sm text-slate-600">{n.body}</p>
                    <p className="mt-2 text-[11px] text-slate-400">
                      {new Date(n.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {n.actionUrl && (
                      <Link
                        to={n.actionUrl}
                        onClick={() => {
                          if (!n.readAt) {
                            apiRequest(`/notifications/${n.id}/read`, { method: 'POST' }).then(() => {
                              queryClient.invalidateQueries({ queryKey: ['notifications'] });
                              queryClient.invalidateQueries({ queryKey: ['unreadNotifications'] });
                            });
                          }
                        }}
                        className="ys-btn-secondary !px-2.5 !py-1 !text-xs"
                      >
                        Open
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <aside className="lg:col-span-4">
          {prefs && (
            <div className="ys-card p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-saffron-600" />
                <h2 className="text-base font-bold text-navy-900">Delivery Settings</h2>
              </div>
              {!prefs.serverSmtpConfigured && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <strong>SMTP not configured yet:</strong> In-app notifications work immediately. Outbound email delivery requires setting <code>YATRASETU_MAIL_ENABLED=true</code> and SMTP credentials on the server.
                </div>
              )}
              {(
                [
                  ['inAppGroupUpdates', 'In-app group & invitation updates'],
                  ['inAppItineraryChanges', 'In-app itinerary schedule changes'],
                  ['inAppTaskAssignments', 'In-app checklist task assignments'],
                  ['emailJoinEvents', 'Email alerts for join requests & approvals'],
                  ['emailImportantUpdates', 'Email alerts for important group changes'],
                ] as const
              ).map(([field, label]) => (
                <label key={field} className="flex items-center justify-between gap-2 text-xs text-slate-700">
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    checked={prefs[field]}
                    onChange={(e) =>
                      togglePrefMutation.mutate({
                        ...prefs,
                        [field]: e.target.checked,
                      })
                    }
                    className="rounded border-slate-300 text-saffron-600"
                  />
                </label>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

// 20. PROFILE & PREFERENCES PAGE
export function ProfilePage() {
  const { pushToast } = useToast();
  const { refreshUser } = useAuth();
  const { setLanguage } = useI18n();
  const queryClient = useQueryClient();

  const { data: profile, isLoading } = useQuery({
    queryKey: ['myProfile'],
    queryFn: () => apiRequest<UserProfile>('/me/profile'),
  });

  const [form, setForm] = useState({
    displayName: '',
    preferredLanguage: 'en' as SupportedLanguage,
    homeCity: '',
    homeState: '',
    emergencyNote: '',
    dietaryNotes: '',
    mobilityAccessibilityNeeds: '',
    shareContactWithOrganizers: false,
    optionalContactPhone: '',
    defaultAccompanyingCount: 0,
  });

  useEffect(() => {
    if (profile) {
      setForm({
        displayName: profile.displayName,
        preferredLanguage: profile.preferredLanguage,
        homeCity: profile.homeCity || '',
        homeState: profile.homeState || '',
        emergencyNote: profile.emergencyNote || '',
        dietaryNotes: profile.dietaryNotes || '',
        mobilityAccessibilityNeeds: profile.mobilityAccessibilityNeeds || '',
        shareContactWithOrganizers: profile.shareContactWithOrganizers,
        optionalContactPhone: profile.optionalContactPhone || '',
        defaultAccompanyingCount: profile.defaultAccompanyingCount,
      });
    }
  }, [profile]);

  if (isLoading || !profile) return <LoadingState />;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/me/profile', {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      setLanguage(form.preferredLanguage);
      await refreshUser();
      queryClient.invalidateQueries({ queryKey: ['myProfile'] });
      pushToast('success', 'Profile and privacy preferences updated.');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Update failed.');
    }
  };

  return (
    <div className="ys-container max-w-3xl py-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Profile & Preferences</h1>
          <p className="text-sm text-slate-600">Signed in as {profile.email}</p>
        </div>
        <Link to="/settings/security" className="ys-btn-secondary !py-2 !text-xs">
          Security & Password →
        </Link>
      </div>

      <form onSubmit={handleSave} className="mt-6 ys-card space-y-5 p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pf-name" className="ys-label">Display Name *</label>
            <input
              id="pf-name"
              required
              minLength={2}
              value={form.displayName}
              onChange={(e) => setForm({ ...form, displayName: e.target.value })}
              className="ys-input"
            />
          </div>
          <div>
            <label htmlFor="pf-lang" className="ys-label">Preferred Language</label>
            <select
              id="pf-lang"
              value={form.preferredLanguage}
              onChange={(e) => setForm({ ...form, preferredLanguage: e.target.value as SupportedLanguage })}
              className="ys-input"
            >
              <option value="en">English</option>
              <option value="hi">हिन्दी (Hindi)</option>
              <option value="mr">मराठी (Marathi)</option>
            </select>
          </div>
          <div>
            <label htmlFor="pf-city" className="ys-label">Home City (Optional)</label>
            <input
              id="pf-city"
              value={form.homeCity}
              onChange={(e) => setForm({ ...form, homeCity: e.target.value })}
              className="ys-input"
              placeholder="e.g., Pune"
            />
          </div>
          <div>
            <label htmlFor="pf-state" className="ys-label">State (Optional)</label>
            <input
              id="pf-state"
              value={form.homeState}
              onChange={(e) => setForm({ ...form, homeState: e.target.value })}
              className="ys-input"
              placeholder="e.g., Maharashtra"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pf-phone" className="ys-label">Optional Phone (Hidden unless shared below)</label>
            <input
              id="pf-phone"
              value={form.optionalContactPhone}
              onChange={(e) => setForm({ ...form, optionalContactPhone: e.target.value })}
              className="ys-input"
              placeholder="+91 ..."
            />
          </div>
          <div>
            <label htmlFor="pf-acc" className="ys-label">Default Accompanying Family Count</label>
            <input
              id="pf-acc"
              type="number"
              min={0}
              max={25}
              value={form.defaultAccompanyingCount}
              onChange={(e) => setForm({ ...form, defaultAccompanyingCount: Number(e.target.value) })}
              className="ys-input"
            />
          </div>
        </div>

        <div>
          <label htmlFor="pf-access" className="ys-label">Mobility or Accessibility Notes (Optional)</label>
          <input
            id="pf-access"
            value={form.mobilityAccessibilityNeeds}
            onChange={(e) => setForm({ ...form, mobilityAccessibilityNeeds: e.target.value })}
            className="ys-input"
            placeholder="e.g., Prefer step-free routes / shaded rest intervals"
          />
        </div>

        <div>
          <label htmlFor="pf-emg" className="ys-label">Optional Emergency / Medical Note for Group Organizers</label>
          <textarea
            id="pf-emg"
            rows={2}
            value={form.emergencyNote}
            onChange={(e) => setForm({ ...form, emergencyNote: e.target.value })}
            className="ys-input"
            placeholder="Only shown to group organizers if you enable consent below"
          />
        </div>

        <label className="flex items-start gap-2.5 rounded-xl border border-sand-200 bg-sand-50 p-4 text-xs text-slate-700">
          <input
            type="checkbox"
            checked={form.shareContactWithOrganizers}
            onChange={(e) => setForm({ ...form, shareContactWithOrganizers: e.target.checked })}
            className="mt-0.5 rounded border-slate-300 text-saffron-600"
          />
          <span>
            <strong>Privacy Consent:</strong> Allow organizers of groups I join to view my optional contact phone and emergency note. Other regular group members never see your phone number or email.
          </span>
        </label>

        <button type="submit" className="ys-btn-primary">
          <UserCheck className="h-4 w-4" />
          Save Profile & Preferences
        </button>
      </form>
    </div>
  );
}

// 21. SECURITY & ACCOUNT SETTINGS PAGE
export function SecuritySettingsPage() {
  const { user, clearLocalSession } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [deletePhrase, setDeletePhrase] = useState('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [devVerifyLink, setDevVerifyLink] = useState<string | null>(null);

  const { data: sessions } = useQuery({
    queryKey: ['mySessions'],
    queryFn: () => apiRequest<ActiveSession[]>('/me/sessions'),
  });

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/me/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      clearLocalSession();
      pushToast('success', 'Password changed and all older sessions invalidated. Please sign in again.');
      navigate('/login');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Password change failed.');
    }
  };

  const handleRevokeAll = async () => {
    await apiRequest('/me/revoke-all-sessions', { method: 'POST' });
    clearLocalSession();
    pushToast('info', 'All active sessions revoked.');
    navigate('/login');
  };

  const handleDeleteAccount = async () => {
    setConfirmDeleteOpen(false);
    try {
      await apiRequest('/me/delete-account', {
        method: 'POST',
        body: JSON.stringify({
          currentPassword: deletePassword,
          confirmationPhrase: deletePhrase,
        }),
      });
      clearLocalSession();
      pushToast('info', 'Your account and personal profile data have been permanently deleted.');
      navigate('/');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Account deletion failed.');
    }
  };

  return (
    <div className="ys-container max-w-3xl py-10 space-y-6">
      <h1 className="text-2xl font-extrabold text-navy-900">Security & Account Settings</h1>

      {/* Email Verification Card */}
      <section className="ys-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-navy-900">Email Verification Status</h2>
            <p className="text-xs text-slate-600">
              {user?.emailVerified
                ? 'Your email address is verified.'
                : 'Your email address is not yet verified.'}
            </p>
          </div>
          {user?.emailVerified ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="h-4 w-4" /> Verified
            </span>
          ) : (
            <button
              type="button"
              onClick={async () => {
                const res = await apiRequest<{ devResetToken?: string | null; emailDeliveryMode: string }>(
                  '/auth/resend-verification',
                  { method: 'POST' }
                );
                if (res.devResetToken) {
                  setDevVerifyLink(`/verify-email?token=${encodeURIComponent(res.devResetToken)}`);
                }
                pushToast('info', 'Verification token generated.');
              }}
              className="ys-btn-secondary !py-1.5 !text-xs"
            >
              Generate Verification Link
            </button>
          )}
        </div>
        {devVerifyLink && (
          <div className="mt-3 rounded bg-sand-50 p-2.5 text-xs">
            Development Verification Link:{' '}
            <Link to={devVerifyLink} className="font-semibold text-saffron-700 underline">
              Verify Email Now →
            </Link>
          </div>
        )}
      </section>

      {/* Change Password */}
      <form onSubmit={handlePasswordChange} className="ys-card space-y-4 p-6">
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-saffron-600" />
          <h2 className="text-base font-bold text-navy-900">Change Password</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="sec-cur" className="ys-label">Current Password</label>
            <input
              id="sec-cur"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="ys-input"
            />
          </div>
          <div>
            <label htmlFor="sec-new" className="ys-label">New Password (min 8 chars)</label>
            <input
              id="sec-new"
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="ys-input"
            />
          </div>
        </div>
        <button type="submit" className="ys-btn-primary">
          Update Password
        </button>
      </form>

      {/* Active Refresh Sessions */}
      <section className="ys-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-navy-900">Active Signed-In Sessions</h2>
            <p className="text-xs text-slate-600">
              Revoke all sessions immediately if you signed in on a shared cybercafé or family device.
            </p>
          </div>
          <button type="button" onClick={handleRevokeAll} className="ys-btn-secondary !py-1.5 !text-xs">
            Sign Out All Devices
          </button>
        </div>
        <div className="space-y-2 text-xs">
          {sessions?.map((s) => (
            <div key={s.id} className="flex flex-wrap justify-between gap-2 rounded-lg border border-sand-200 p-3">
              <span className="font-medium text-navy-900 truncate max-w-md">
                {s.userAgent || 'Browser Session'} ({s.ipAddress || 'local'})
              </span>
              <span className="text-slate-500">
                Started {new Date(s.createdAt).toLocaleDateString()}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Self-Service Account Deletion */}
      <section className="rounded-xl border border-red-200 bg-white p-6 space-y-4">
        <div className="flex items-center gap-2 text-red-700">
          <ShieldAlert className="h-5 w-5" />
          <h2 className="text-base font-bold">Delete Account & Personal Data</h2>
        </div>
        <p className="text-xs text-slate-600">
          Permanently deactivates your login, revokes all tokens, and scrubs your profile details. Type{' '}
          <code>DELETE MY ACCOUNT</code> below to enable confirmation.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            type="password"
            placeholder="Current password"
            aria-label="Current password to confirm deletion"
            value={deletePassword}
            onChange={(e) => setDeletePassword(e.target.value)}
            className="ys-input"
          />
          <input
            type="text"
            placeholder="Type DELETE MY ACCOUNT"
            aria-label="Confirmation phrase"
            value={deletePhrase}
            onChange={(e) => setDeletePhrase(e.target.value)}
            className="ys-input"
          />
        </div>
        <button
          type="button"
          disabled={!deletePassword || deletePhrase.trim().toUpperCase() !== 'DELETE MY ACCOUNT'}
          onClick={() => setConfirmDeleteOpen(true)}
          className="ys-btn-danger"
        >
          <Trash2 className="h-4 w-4" />
          Permanently Delete My Account
        </button>
      </section>

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Permanently delete your YatraSetu account?"
        description="This action cannot be undone. Your session tokens and personal profile record will be erased immediately."
        confirmLabel="Yes, Delete Account"
        onConfirm={handleDeleteAccount}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </div>
  );
}
