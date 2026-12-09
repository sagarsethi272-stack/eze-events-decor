import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  QrCode,
  Copy,
  Check,
  Smartphone,
  ShieldCheck,
  ExternalLink,
  CheckCircle2,
} from 'lucide-react';
import { buildUpiDeepLink } from '../services/paymentSettingsStore';
import { formatPriceINR } from '../config/businessConfig';

/**
 * Direct UPI QR & UPI ID Payment Widget for EZE EVENTS & DECOR.
 * Supports:
 * - Auto-generated dynamic UPI QR with exact INR amount & booking reference
 * - Owner's uploaded official PhonePe / GPay / Paytm / Bank QR image
 * - 1-click Copy UPI ID & Mobile UPI App deep link (upi://pay?...)
 * - Optional UTR / Transaction Reference input (always stays Pending until Owner verifies)
 */
export default function UpiPaymentCard({
  ownerUpiId = '',
  ownerUpiName = 'EZE EVENTS & DECOR',
  ownerQrUrl = '',
  amount = 0,
  bookingReference = '',
  utrValue = '',
  onUtrChange = null,
  onSubmitUtr = null,
  submittingUtr = false,
  utrSubmitted = '',
  compact = false,
}) {
  const [generatedQrDataUrl, setGeneratedQrDataUrl] = useState('');
  const [qrMode, setQrMode] = useState(ownerQrUrl ? 'uploaded' : 'dynamic');
  const [copied, setCopied] = useState(false);

  const hasUpiId = Boolean(String(ownerUpiId || '').trim());
  const hasUploadedQr = Boolean(String(ownerQrUrl || '').trim());
  const upiUri = hasUpiId
    ? buildUpiDeepLink({
        upiId: ownerUpiId,
        payeeName: ownerUpiName,
        amount,
        note: bookingReference ? `EZE Decor ${bookingReference}` : 'EZE Events Decor Booking',
      })
    : '';

  useEffect(() => {
    setQrMode(hasUploadedQr && !hasUpiId ? 'uploaded' : hasUpiId ? 'dynamic' : 'uploaded');
  }, [hasUpiId, hasUploadedQr]);

  useEffect(() => {
    let active = true;
    if (!upiUri) {
      setGeneratedQrDataUrl('');
      return;
    }
    QRCode.toDataURL(upiUri, {
      width: 240,
      margin: 2,
      color: { dark: '#1E1629', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setGeneratedQrDataUrl(url);
      })
      .catch(() => {
        if (active) setGeneratedQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [upiUri]);

  if (!hasUpiId && !hasUploadedQr) {
    return (
      <div
        style={{
          padding: 14,
          borderRadius: 14,
          background: '#fffbeb',
          border: '1px solid #fcd34d',
          color: '#92400e',
          fontSize: '0.84rem',
        }}
      >
        <strong>Direct UPI QR not configured yet:</strong> Owner can add their Business UPI ID or
        upload their PhonePe / GPay / Paytm QR image in <strong>Admin Dashboard → Settings</strong>.
        You can still submit your booking now — our team will share the official UPI QR on WhatsApp.
      </div>
    );
  }

  const activeQrSrc =
    qrMode === 'uploaded' && hasUploadedQr ? ownerQrUrl : generatedQrDataUrl || ownerQrUrl;

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(ownerUpiId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard fallback ignored
    }
  };

  return (
    <div
      style={{
        padding: compact ? 16 : 20,
        borderRadius: 18,
        background: 'linear-gradient(135deg, #fff9fc 0%, #f7f2ff 100%)',
        border: '1.5px solid rgba(124, 58, 237, 0.22)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 8,
          marginBottom: 14,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <QrCode size={19} color="#7C3AED" />
          <strong style={{ fontSize: '0.98rem', color: 'var(--eze-charcoal)' }}>
            Pay Directly via UPI QR / UPI ID (0% Fee)
          </strong>
        </div>
        {Number(amount) > 0 && (
          <span className="status-pill status-pill--completed" style={{ fontSize: '0.84rem' }}>
            Amount: {formatPriceINR(amount)}
          </span>
        )}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: 18,
          alignItems: 'center',
        }}
      >
        {/* Left: Scannable QR Box */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 8,
            background: '#fff',
            padding: 14,
            borderRadius: 16,
            border: '1px solid var(--eze-border)',
            boxShadow: '0 8px 22px rgba(30, 22, 41, 0.06)',
          }}
        >
          {activeQrSrc && (
            <img
              src={activeQrSrc}
              alt="Scan UPI QR Code to pay EZE EVENTS & DECOR"
              style={{
                width: 196,
                height: 196,
                objectFit: 'contain',
                borderRadius: 10,
              }}
            />
          )}
          <span style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--eze-muted)', textAlign: 'center' }}>
            Scan with GPay • PhonePe • Paytm • BHIM
          </span>
          {hasUpiId && hasUploadedQr && (
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
              <button
                type="button"
                className={`chip ${qrMode === 'dynamic' ? 'active' : ''}`}
                style={{ padding: '4px 10px', fontSize: '0.72rem' }}
                onClick={() => setQrMode('dynamic')}
              >
                Auto-Amount QR
              </button>
              <button
                type="button"
                className={`chip ${qrMode === 'uploaded' ? 'active' : ''}`}
                style={{ padding: '4px 10px', fontSize: '0.72rem' }}
                onClick={() => setQrMode('uploaded')}
              >
                Official Standee QR
              </button>
            </div>
          )}
        </div>

        {/* Right: UPI ID, Mobile Deep Link & UTR Field */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 0 }}>
          <div style={{ fontSize: '0.84rem', color: 'var(--eze-muted)' }}>
            Payee: <strong style={{ color: 'var(--eze-charcoal)' }}>{ownerUpiName}</strong>
          </div>

          {hasUpiId && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                background: '#fff',
                border: '1px solid var(--eze-border)',
                borderRadius: 12,
                padding: '9px 12px',
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '0.72rem', color: 'var(--eze-muted)', fontWeight: 700 }}>
                  OFFICIAL UPI ID
                </div>
                <strong
                  style={{
                    fontFamily: 'monospace',
                    fontSize: '0.94rem',
                    color: 'var(--eze-purple-deep)',
                    wordBreak: 'break-all',
                  }}
                >
                  {ownerUpiId}
                </strong>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleCopyUpi}
                style={{ flexShrink: 0 }}
              >
                {copied ? <Check size={14} color="#16A34A" /> : <Copy size={14} />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          )}

          {upiUri && (
            <a href={upiUri} className="btn btn-primary btn-sm" style={{ width: '100%' }}>
              <Smartphone size={15} />
              Open UPI App (GPay / PhonePe / Paytm)
              <ExternalLink size={13} />
            </a>
          )}

          {onUtrChange && (
            <div className="form-field" style={{ marginTop: 4 }}>
              <label className="form-label" style={{ fontSize: '0.8rem' }}>
                Paid already? Enter 12-digit UPI UTR / Ref No. (Optional)
              </label>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <input
                  className="form-input"
                  style={{ flex: 1, minWidth: 160, padding: '8px 11px', fontSize: '0.88rem' }}
                  value={utrValue}
                  onChange={(e) => onUtrChange(e.target.value)}
                  placeholder="e.g., 434012345678"
                />
                {onSubmitUtr && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={submittingUtr || !String(utrValue || '').trim()}
                    onClick={onSubmitUtr}
                  >
                    {submittingUtr ? 'Saving...' : 'Submit UTR'}
                  </button>
                )}
              </div>
            </div>
          )}

          {utrSubmitted && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 10px',
                borderRadius: 10,
                background: '#f0fdf4',
                border: '1px solid #bbf7d0',
                color: '#166534',
                fontSize: '0.8rem',
                fontWeight: 700,
              }}
            >
              <CheckCircle2 size={15} />
              <span>UTR {utrSubmitted} saved — Owner will verify &amp; mark Paid shortly.</span>
            </div>
          )}

          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 6,
              fontSize: '0.76rem',
              color: 'var(--eze-muted)',
            }}
          >
            <ShieldCheck size={14} color="#16A34A" style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              Your booking stays <strong>Pending</strong> until our owner confirms the UPI payment
              in their bank/UPI app.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
