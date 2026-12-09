import { useEffect, useRef, useState, useCallback } from 'react';

/**
 * Inactivity Auto-Lock / Auto-Logout Hook for Financial Portals (Admin & Vendor).
 * - Default: 15 minutes idle timeout, with a 60-second warning banner before automatic sign-out.
 * - Resets cleanly on mouse, keyboard, click, scroll, or touch interaction.
 */
export function useSessionSecurity({
  onTimeout,
  idleMinutes = 15,
  warningSeconds = 60,
  enabled = true,
}) {
  const [showWarning, setShowWarning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(warningSeconds);
  const lastActivityRef = useRef(Date.now());

  const resetActivity = useCallback(() => {
    lastActivityRef.current = Date.now();
    setShowWarning(false);
    setSecondsLeft(warningSeconds);
  }, [warningSeconds]);

  useEffect(() => {
    if (!enabled) return;

    const events = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart'];
    const handleEvent = () => {
      // Only auto-reset silently if warning is not already active
      if (!showWarning) {
        lastActivityRef.current = Date.now();
      }
    };

    events.forEach((ev) => window.addEventListener(ev, handleEvent, { passive: true }));

    const idleMs = idleMinutes * 60 * 1000;
    const warnMs = Math.max(10000, idleMs - warningSeconds * 1000);

    const interval = setInterval(() => {
      const elapsed = Date.now() - lastActivityRef.current;
      if (elapsed >= idleMs) {
        clearInterval(interval);
        setShowWarning(false);
        onTimeout?.();
      } else if (elapsed >= warnMs) {
        setShowWarning(true);
        setSecondsLeft(Math.max(1, Math.ceil((idleMs - elapsed) / 1000)));
      }
    }, 1000);

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, handleEvent));
      clearInterval(interval);
    };
  }, [enabled, idleMinutes, warningSeconds, showWarning, onTimeout]);

  return {
    showWarning,
    secondsLeft,
    staySignedIn: resetActivity,
  };
}

/**
 * Banking & UPI Formatting + Validation Helpers
 */
export function maskBankAccount(accountNumber) {
  const clean = String(accountNumber || '').replace(/\s+/g, '');
  if (!clean) return 'Not added';
  if (clean.length <= 4) return clean;
  return `${'•'.repeat(clean.length - 4)}${clean.slice(-4)}`;
}

export function maskUpiId(upi) {
  const clean = String(upi || '').trim();
  if (!clean || !clean.includes('@')) return clean || 'Not added';
  const [userPart, handle] = clean.split('@');
  if (userPart.length <= 2) return `${userPart[0] || '*'}*@${handle}`;
  return `${userPart.slice(0, 2)}${'•'.repeat(Math.min(5, userPart.length - 2))}@${handle}`;
}

export function validateIndianIfsc(ifsc) {
  if (!ifsc || !String(ifsc).trim()) return true; // optional if using UPI only
  return /^[A-Z]{4}0[A-Z0-9]{6}$/.test(String(ifsc).trim().toUpperCase());
}

export function validateIndianBankAccount(acc) {
  if (!acc || !String(acc).trim()) return true;
  return /^[0-9]{9,18}$/.test(String(acc).replace(/\s+/g, ''));
}

export function validateUpiId(upi) {
  if (!upi || !String(upi).trim()) return true;
  return /^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/.test(String(upi).trim());
}
