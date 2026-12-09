import React, { useState } from 'react';
import { ShieldCheck, Lock, AlertCircle, X } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

/**
 * Password Re-Authentication Gate for Sensitive Financial Actions:
 * - Vendor updating Bank Account / IFSC / UPI ID
 * - Admin confirming customer payment status (Paid / Refunded)
 * - Admin recording Vendor Salary / Event Payout or verifying Vendor Bank details
 * Verifies the active user's actual Supabase password before executing the action.
 */
export default function SecurityReauthModal({
  open,
  title = 'Confirm Your Password to Proceed',
  description = 'For financial security, please re-enter your account password to authorize this sensitive change.',
  actionSummary = '',
  userEmail = '',
  onConfirm,
  onClose,
}) {
  const [password, setPassword] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleVerify = async (e) => {
    e.preventDefault();
    if (!password) return;
    setVerifying(true);
    setError('');

    if (!isSupabaseConfigured || !supabase || !userEmail) {
      setError('Active Supabase session required for password verification.');
      setVerifying(false);
      return;
    }

    const { error: authErr } = await supabase.auth.signInWithPassword({
      email: userEmail,
      password,
    });

    if (authErr) {
      setError('Incorrect password. Verification failed — no changes were saved.');
      setPassword('');
      setVerifying(false);
      return;
    }

    setPassword('');
    setVerifying(false);
    await onConfirm?.();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 250,
        background: 'rgba(18, 10, 28, 0.72)',
        backdropFilter: 'blur(4px)',
        display: 'grid',
        placeItems: 'center',
        padding: 20,
      }}
    >
      <div className="exec-surface" style={{ maxWidth: 460, width: '100%', padding: 28 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 12,
                background: 'var(--eze-pink-soft)',
                color: 'var(--eze-pink-dark)',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <ShieldCheck size={22} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.2rem' }}>{title}</h3>
              <span style={{ fontSize: '0.76rem', color: 'var(--eze-muted)' }}>{userEmail}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setPassword('');
              setError('');
              onClose?.();
            }}
            style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 4 }}
            aria-label="Close security modal"
          >
            <X size={18} />
          </button>
        </div>

        <p style={{ margin: '14px 0', fontSize: '0.86rem', color: 'var(--eze-muted)' }}>
          {description}
        </p>

        {actionSummary && (
          <div
            style={{
              padding: '10px 12px',
              borderRadius: 12,
              background: '#f5f3ff',
              border: '1px solid rgba(124, 58, 237, 0.2)',
              color: 'var(--eze-purple-deep)',
              fontSize: '0.84rem',
              fontWeight: 700,
              marginBottom: 14,
            }}
          >
            {actionSummary}
          </div>
        )}

        <form onSubmit={handleVerify} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="form-field">
            <label className="form-label">Current Account Password *</label>
            <input
              type="password"
              className="form-input"
              required
              autoFocus
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Re-enter password to authorize"
            />
          </div>

          {error && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                color: '#dc2626',
                fontSize: '0.82rem',
                fontWeight: 700,
              }}
            >
              <AlertCircle size={15} />
              <span>{error}</span>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={verifying}
              onClick={() => {
                setPassword('');
                setError('');
                onClose?.();
              }}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={verifying || !password}>
              <Lock size={14} />
              {verifying ? 'Verifying...' : 'Authorize & Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
