import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldCheck, Briefcase, Lock, AlertCircle, CheckCircle2, Mail, KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabaseClient';

/**
 * Private dedicated login portal for:
 * - /admin/login  (strictly allows ONLY role === 'admin')
 * - /vendor/login (strictly allows ONLY role === 'vendor')
 * Includes built-in Forgot Password & Set New Password recovery flow.
 * Never shown publicly in storefront footer.
 */
export default function PortalLoginPage({ portal = 'vendor' }) {
  const isAdminPortal = portal === 'admin';
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    isAuthenticated,
    role,
    signIn,
    signOut,
    sendPasswordReset,
    updatePassword,
    loading: authLoading,
  } = useAuth();
  const navigate = useNavigate();

  const initialMode =
    searchParams.get('mode') === 'reset' || window.location.hash.includes('type=recovery')
      ? 'reset'
      : searchParams.get('mode') === 'forgot'
        ? 'forgot'
        : 'login';

  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockSeconds, setLockSeconds] = useState(0);

  useEffect(() => {
    const paramMode = searchParams.get('mode');
    if (paramMode === 'reset' || window.location.hash.includes('type=recovery')) {
      setMode('reset');
    } else if (paramMode === 'forgot') {
      setMode('forgot');
    }
  }, [searchParams]);

  useEffect(() => {
    if (!supabase) return undefined;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setMode('reset');
      }
    });
    return () => subscription?.unsubscribe();
  }, []);

  useEffect(() => {
    if (lockSeconds <= 0) return;
    const t = setInterval(() => {
      setLockSeconds((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [lockSeconds]);

  useEffect(() => {
    // Do NOT auto-redirect while user is setting their new password from a recovery link!
    if (mode === 'reset' || authLoading || !isAuthenticated) return;
    if (isAdminPortal && role === 'admin') {
      navigate('/admin', { replace: true });
    } else if (!isAdminPortal && role === 'vendor') {
      navigate('/vendor', { replace: true });
    }
  }, [mode, authLoading, isAuthenticated, role, isAdminPortal, navigate]);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setSuccess('');
    setPassword('');
    setNewPassword('');
    setConfirmPassword('');
    if (nextMode === 'login') {
      setSearchParams({});
    } else {
      setSearchParams({ mode: nextMode });
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError('');
    setSuccess('');

    const redirectPath = isAdminPortal ? '/admin/login?mode=reset' : '/vendor/login?mode=reset';
    const { error: resetErr } = await sendPasswordReset(email, redirectPath);
    if (resetErr) {
      setError(resetErr.message || 'Unable to send password reset email right now.');
    } else {
      setSuccess(
        `Password reset link sent to ${email.trim().toLowerCase()}! Open the link in your Gmail inbox (check Spam too) to set your own new password.`
      );
    }
    setSubmitting(false);
  };

  const handleUpdatePasswordSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSuccess('');

    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters for portal security.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New Password and Confirm Password do not match.');
      return;
    }

    setSubmitting(true);
    const { error: updErr } = await updatePassword(newPassword);
    if (updErr) {
      setError(
        updErr.message ||
          'Reset link may have expired. Click "Forgot Password?" to request a fresh reset email.'
      );
      setSubmitting(false);
      return;
    }

    setNewPassword('');
    setConfirmPassword('');
    await signOut();
    setMode('login');
    setSearchParams({});
    setSuccess('Password updated securely! You can now sign in with your new password below.');
    setSubmitting(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (lockSeconds > 0 || submitting) return;
    setSubmitting(true);
    setError('');
    setSuccess('');

    const { data, error: signInErr } = await signIn({ email, password });
    if (signInErr || !data?.user) {
      const nextFails = failedAttempts + 1;
      setFailedAttempts(nextFails);
      setPassword('');
      if (nextFails >= 5) {
        setLockSeconds(30);
        setFailedAttempts(0);
        setError('Too many failed sign-in attempts. Login temporarily locked for 30 seconds.');
      } else {
        setError(signInErr?.message || 'Invalid login credentials.');
      }
      setSubmitting(false);
      return;
    }

    setFailedAttempts(0);

    // Verify exact role directly from profiles table before routing
    let actualRole = 'customer';
    if (supabase) {
      const { data: prof } = await supabase
        .from('profiles')
        .select('role, is_active')
        .eq('id', data.user.id)
        .maybeSingle();

      if (prof?.is_active === false) {
        await signOut();
        setError('This account has been deactivated. Please contact the EZE Events owner.');
        setSubmitting(false);
        return;
      }
      actualRole = prof?.role || 'customer';
    }

    if (isAdminPortal && actualRole !== 'admin') {
      await signOut();
      setError(
        actualRole === 'vendor'
          ? 'This is the Admin-only login. Vendors must sign in at /vendor/login.'
          : 'Access denied: Only verified Admin accounts can sign in here.'
      );
      setSubmitting(false);
      return;
    }

    if (!isAdminPortal && actualRole !== 'vendor') {
      await signOut();
      setError(
        actualRole === 'admin'
          ? 'Admin accounts can only open the Admin Dashboard (/admin/login), not the Vendor Portal.'
          : 'Access denied: Only registered Vendor Partner accounts can sign in here.'
      );
      setSubmitting(false);
      return;
    }

    navigate(isAdminPortal ? '/admin' : '/vendor', { replace: true });
    setSubmitting(false);
  };

  return (
    <div
      className="section-block"
      style={{
        minHeight: 'calc(100vh - 140px)',
        display: 'grid',
        placeItems: 'center',
        background: 'linear-gradient(155deg, #1b1129 0%, #3b124d 55%, #1c1029 100%)',
      }}
    >
      <div className="container" style={{ maxWidth: 460 }}>
        <div
          className="card-panel"
          style={{
            padding: 34,
            borderRadius: 26,
            boxShadow: '0 28px 60px rgba(0, 0, 0, 0.35)',
          }}
        >
          <div style={{ textAlign: 'center', marginBottom: 24 }}>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 18,
                margin: '0 auto 14px',
                background: isAdminPortal
                  ? 'linear-gradient(135deg, #E11D74, #7C3AED)'
                  : 'linear-gradient(135deg, #7C3AED, #F97316)',
                color: '#fff',
                display: 'grid',
                placeItems: 'center',
                boxShadow: '0 10px 24px rgba(124, 58, 237, 0.3)',
              }}
            >
              {isAdminPortal ? <ShieldCheck size={28} /> : <Briefcase size={28} />}
            </div>

            <span className="section-eyebrow" style={{ marginBottom: 6 }}>
              {isAdminPortal ? 'Private Owner Portal' : 'Private Vendor Partner Portal'}
            </span>
            <h1 style={{ margin: '4px 0 6px', fontSize: '1.75rem' }}>
              {mode === 'forgot'
                ? isAdminPortal
                  ? 'Reset Admin Password'
                  : 'Reset Vendor Password'
                : mode === 'reset'
                  ? 'Set Your New Password'
                  : isAdminPortal
                    ? 'EZE Admin Login'
                    : 'EZE Vendor Login'}
            </h1>
            <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--eze-muted)' }}>
              {mode === 'forgot'
                ? 'Enter your registered email address and we will email you a secure link to set your own password.'
                : mode === 'reset'
                  ? 'Create a strong new password (minimum 8 characters) for your private portal account.'
                  : isAdminPortal
                    ? 'Strictly restricted to verified EZE EVENTS & DECOR Administrators.'
                    : 'Sign in with your approved vendor credentials to manage your assigned events, earnings & payouts.'}
            </p>
          </div>

          {mode === 'login' && isAuthenticated && ((isAdminPortal && role !== 'admin') || (!isAdminPortal && role !== 'vendor')) && (
            <div
              style={{
                padding: 12,
                borderRadius: 12,
                background: '#fff7ed',
                border: '1px solid #fed7aa',
                color: '#9a3412',
                fontSize: '0.83rem',
                marginBottom: 16,
              }}
            >
              You are currently signed in as <strong>{role}</strong>. Sign out or enter a{' '}
              <strong>{isAdminPortal ? 'admin' : 'vendor'}</strong> account below.
            </div>
          )}

          {mode === 'login' && (
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="form-field">
                <label className="form-label">
                  {isAdminPortal ? 'Admin Email *' : 'Vendor Email *'}
                </label>
                <input
                  type="email"
                  className="form-input"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={isAdminPortal ? 'ezeevent039@gmail.com' : 'vendor@example.com'}
                />
              </div>

              <div className="form-field">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <label className="form-label" style={{ margin: 0 }}>Password *</label>
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    style={{
                      border: 'none',
                      background: 'transparent',
                      padding: 0,
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      color: 'var(--eze-pink-dark)',
                      cursor: 'pointer',
                    }}
                  >
                    Forgot Password?
                  </button>
                </div>
                <input
                  type="password"
                  className="form-input"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                />
              </div>

              {error && (
                <div
                  style={{
                    display: 'flex',
                    gap: 8,
                    alignItems: 'flex-start',
                    padding: 11,
                    borderRadius: 12,
                    background: '#fef2f2',
                    color: '#dc2626',
                    fontSize: '0.83rem',
                    fontWeight: 600,
                  }}
                >
                  <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div
                  style={{
                    display: 'flex',
                    gap: 8,
                    alignItems: 'flex-start',
                    padding: 11,
                    borderRadius: 12,
                    background: '#f0fdf4',
                    color: '#15803d',
                    fontSize: '0.83rem',
                    fontWeight: 600,
                  }}
                >
                  <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: 1 }} />
                  <span>{success}</span>
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting || lockSeconds > 0}
                style={{ marginTop: 4 }}
              >
                <Lock size={16} />
                {lockSeconds > 0
                  ? `Locked (${lockSeconds}s)`
                  : submitting
                  ? 'Verifying Role...'
                  : isAdminPortal
                  ? 'Sign In to Admin Dashboard'
                  : 'Sign In to Vendor Portal'}
              </button>
            </form>
          )}

          {mode === 'forgot' && (
            <form onSubmit={handleForgotSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="form-field">
                <label className="form-label">
                  {isAdminPortal ? 'Registered Admin Gmail *' : 'Registered Vendor Email *'}
                </label>
                <input
                  type="email"
                  className="form-input"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={isAdminPortal ? 'ezeevent039@gmail.com' : 'vendor@example.com'}
                />
              </div>

              {error && (
                <div
                  style={{
                    display: 'flex',
                    gap: 8,
                    alignItems: 'flex-start',
                    padding: 11,
                    borderRadius: 12,
                    background: '#fef2f2',
                    color: '#dc2626',
                    fontSize: '0.83rem',
                    fontWeight: 600,
                  }}
                >
                  <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div
                  style={{
                    display: 'flex',
                    gap: 8,
                    alignItems: 'flex-start',
                    padding: 11,
                    borderRadius: 12,
                    background: '#f0fdf4',
                    color: '#15803d',
                    fontSize: '0.83rem',
                    fontWeight: 600,
                  }}
                >
                  <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: 1 }} />
                  <span>{success}</span>
                </div>
              )}

              <button type="submit" className="btn btn-primary" disabled={submitting}>
                <Mail size={16} />
                {submitting ? 'Sending Reset Email...' : 'Send Password Reset Link'}
              </button>

              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => switchMode('login')}
              >
                ← Back to Sign In
              </button>
            </form>
          )}

          {mode === 'reset' && (
            <form onSubmit={handleUpdatePasswordSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="form-field">
                <label className="form-label">New Password (min 8 characters) *</label>
                <input
                  type="password"
                  className="form-input"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Choose a strong private password"
                />
              </div>

              <div className="form-field">
                <label className="form-label">Confirm New Password *</label>
                <input
                  type="password"
                  className="form-input"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your new password"
                />
              </div>

              {error && (
                <div
                  style={{
                    display: 'flex',
                    gap: 8,
                    alignItems: 'flex-start',
                    padding: 11,
                    borderRadius: 12,
                    background: '#fef2f2',
                    color: '#dc2626',
                    fontSize: '0.83rem',
                    fontWeight: 600,
                  }}
                >
                  <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
                  <span>{error}</span>
                </div>
              )}

              <button type="submit" className="btn btn-primary" disabled={submitting}>
                <KeyRound size={16} />
                {submitting ? 'Updating Password...' : 'Save New Password'}
              </button>

              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => switchMode('forgot')}
              >
                Need a fresh reset link? Resend
              </button>
            </form>
          )}

          <div style={{ textAlign: 'center', marginTop: 18, fontSize: '0.82rem', color: 'var(--eze-muted)' }}>
            <Link to="/">← Back to Storefront</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
