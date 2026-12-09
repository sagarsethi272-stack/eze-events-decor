import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, Mail, User, Phone, Sparkles, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabaseClient';

export default function AuthPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const mode = searchParams.get('mode') || 'login';
  const nextPath = searchParams.get('next') || '';

  const { signIn, signUp, sendPasswordReset, updatePassword, isSupabaseConfigured } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const switchMode = (nextMode) => {
    setError('');
    setSuccess('');
    setSearchParams({ mode: nextMode });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    if (mode === 'login') {
      const { data, error: err } = await signIn({ email: form.email, password: form.password });
      if (err) {
        setError(err.message);
      } else {
        let target = nextPath || '/account';
        if (!nextPath && supabase && data?.user?.id) {
          const { data: prof } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', data.user.id)
            .maybeSingle();
          if (prof?.role === 'admin') target = '/admin';
          else if (prof?.role === 'vendor') target = '/vendor';
        }
        navigate(target);
      }
    } else if (mode === 'signup') {
      if (form.password.length < 6) {
        setError('Password must be at least 6 characters.');
        setLoading(false);
        return;
      }
      if (form.password !== form.confirmPassword) {
        setError('Passwords do not match.');
        setLoading(false);
        return;
      }
      const { error: err } = await signUp({
        name: form.name,
        phone: form.phone,
        email: form.email,
        password: form.password,
      });
      if (err) {
        setError(err.message);
      } else {
        setSuccess(
          'Account created! Please check your email inbox to verify your account (if email confirmation is enabled in Supabase), or sign in directly.'
        );
      }
    } else if (mode === 'forgot') {
      const { error: err } = await sendPasswordReset(form.email);
      if (err) setError(err.message);
      else setSuccess('Password reset instructions have been sent to your email.');
    } else if (mode === 'reset') {
      if (form.password.length < 6) {
        setError('New password must be at least 6 characters.');
        setLoading(false);
        return;
      }
      if (form.password !== form.confirmPassword) {
        setError('New password and Confirm password do not match.');
        setLoading(false);
        return;
      }
      const { error: err } = await updatePassword(form.password);
      if (err) setError(err.message);
      else {
        setForm((prev) => ({ ...prev, password: '', confirmPassword: '' }));
        setSuccess('Your password has been updated successfully! You can now sign in with your new password.');
      }
    }

    setLoading(false);
  };

  return (
    <div className="section-block section-block--tinted">
      <div className="container" style={{ maxWidth: 500 }}>
        <div className="card-panel" style={{ padding: 32 }}>
          <div style={{ textAlign: 'center', marginBottom: 22 }}>
            <span className="section-eyebrow">
              <Sparkles size={13} />
              Supabase Secured Account
            </span>
            <h1 style={{ margin: '4px 0 6px', fontSize: '1.85rem' }}>
              {mode === 'signup' && 'Create Your EZE Account'}
              {mode === 'login' && 'Welcome Back to EZE Events'}
              {mode === 'forgot' && 'Reset Your Password'}
              {mode === 'reset' && 'Choose a New Password'}
            </h1>
            <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--eze-muted)' }}>
              Access your bookings, payment receipts, saved wishlist, addresses, and special date
              reminders.
            </p>
          </div>

          {!isSupabaseConfigured && (
            <div
              style={{
                padding: 12,
                borderRadius: 12,
                background: '#fff7ed',
                border: '1px solid #fed7aa',
                color: '#9a3412',
                fontSize: '0.82rem',
                marginBottom: 16,
                display: 'flex',
                gap: 8,
              }}
            >
              <AlertCircle size={18} style={{ flexShrink: 0 }} />
              <span>
                Connect Supabase in <code>.env</code> (<code>VITE_SUPABASE_URL</code> &amp;{' '}
                <code>VITE_SUPABASE_ANON_KEY</code>) to enable real authentication. We do not mock
                or fake customer sign-in.
              </span>
            </div>
          )}

          <div className="chip-row" style={{ justifyContent: 'center', marginBottom: 20 }}>
            <button
              type="button"
              className={`chip ${mode === 'login' ? 'active' : ''}`}
              onClick={() => switchMode('login')}
            >
              Login
            </button>
            <button
              type="button"
              className={`chip ${mode === 'signup' ? 'active' : ''}`}
              onClick={() => switchMode('signup')}
            >
              Sign Up
            </button>
            <button
              type="button"
              className={`chip ${mode === 'forgot' ? 'active' : ''}`}
              onClick={() => switchMode('forgot')}
            >
              Forgot Password
            </button>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {mode === 'signup' && (
              <>
                <div className="form-field">
                  <label className="form-label">Full Name *</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      className="form-input"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="Your full name"
                    />
                  </div>
                </div>
                <div className="form-field">
                  <label className="form-label">Mobile Number (+91) *</label>
                  <input
                    className="form-input"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+91 98XXXXXXXX"
                  />
                </div>
              </>
            )}

            {mode !== 'reset' && (
              <div className="form-field">
                <label className="form-label">Email Address *</label>
                <input
                  type="email"
                  className="form-input"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@example.com"
                />
              </div>
            )}

            {mode !== 'forgot' && (
              <div className="form-field">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <label className="form-label" style={{ margin: 0 }}>
                    {mode === 'reset' ? 'New Password *' : 'Password *'}
                  </label>
                  {mode === 'login' && (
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
                  )}
                </div>
                <input
                  type="password"
                  className="form-input"
                  required
                  minLength={6}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Minimum 6 characters"
                />
              </div>
            )}

            {(mode === 'signup' || mode === 'reset') && (
              <div className="form-field">
                <label className="form-label">
                  {mode === 'reset' ? 'Confirm New Password *' : 'Confirm Password *'}
                </label>
                <input
                  type="password"
                  className="form-input"
                  required
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                  placeholder="Re-enter password"
                />
              </div>
            )}

            {error && (
              <div style={{ color: '#dc2626', fontSize: '0.84rem', fontWeight: 600 }}>{error}</div>
            )}
            {success && (
              <div
                style={{
                  color: '#15803d',
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  display: 'flex',
                  gap: 6,
                  alignItems: 'flex-start',
                }}
              >
                <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{success}</span>
              </div>
            )}

            <button type="submit" className="btn btn-primary" disabled={loading}>
              <Lock size={16} />
              {loading
                ? 'Please wait...'
                : mode === 'signup'
                ? 'Create Account'
                : mode === 'forgot'
                ? 'Send Reset Link'
                : mode === 'reset'
                ? 'Update Password'
                : 'Sign In'}
            </button>
          </form>

          <div style={{ textAlign: 'center', marginTop: 18, fontSize: '0.82rem', color: 'var(--eze-muted)' }}>
            <Link to="/">← Back to EZE EVENTS &amp; DECOR Storefront</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
