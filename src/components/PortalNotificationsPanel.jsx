import React, { useState } from 'react';
import { Bell, CheckCheck, Sparkles, ArrowRight, X } from 'lucide-react';

/**
 * Live Notification Center Banner + Drawer for BOTH Admin Dashboard and Vendor Portal.
 * - Shows unread badge count prominently
 * - Clicking any notification marks it read and jumps directly to the relevant tab
 * - Includes "Mark all read" button
 */
export default function PortalNotificationsPanel({
  notifications = [],
  onSelectNotification,
  onMarkRead,
  onMarkAllRead,
  portalLabel = 'Portal',
}) {
  const [open, setOpen] = useState(false);
  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <div style={{ position: 'relative' }}>
      <div
        className="exec-surface"
        style={{
          padding: '12px 18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
          background:
            unreadCount > 0
              ? 'linear-gradient(135deg, #fff5f9 0%, #f5f0ff 100%)'
              : '#fff',
          borderColor: unreadCount > 0 ? 'rgba(225, 29, 116, 0.28)' : undefined,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              background: unreadCount > 0 ? 'var(--grad-celebration)' : '#f3e8ff',
              color: unreadCount > 0 ? '#fff' : '#6d28d9',
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
            }}
          >
            <Bell size={18} />
          </div>
          <div style={{ minWidth: 0 }}>
            <strong style={{ fontSize: '0.92rem', display: 'block', color: 'var(--eze-charcoal)' }}>
              {unreadCount > 0
                ? `${unreadCount} New ${portalLabel} Notification${unreadCount > 1 ? 's' : ''}`
                : `${portalLabel} Notifications — All Caught Up`}
            </strong>
            <span style={{ fontSize: '0.78rem', color: 'var(--eze-muted)', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {notifications[0]
                ? `Latest: ${notifications[0].title}`
                : 'Real-time updates for assignments, confirmations, payouts & payments appear here.'}
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          {unreadCount > 0 && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onMarkAllRead}
            >
              <CheckCheck size={14} /> Mark All Read
            </button>
          )}
          <button
            type="button"
            className={`btn btn-sm ${unreadCount > 0 ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setOpen((o) => !o)}
          >
            <Bell size={14} />
            {open ? 'Hide Alerts' : `View Alerts (${notifications.length})`}
          </button>
        </div>
      </div>

      {open && (
        <div
          className="exec-surface"
          style={{
            marginTop: 10,
            padding: 18,
            maxHeight: 380,
            overflowY: 'auto',
            borderColor: 'rgba(124, 58, 237, 0.22)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.95rem' }}>
              <Sparkles size={15} color="#E11D74" />
              Live {portalLabel} Activity Feed ({notifications.length})
            </strong>
            <button
              type="button"
              onClick={() => setOpen(false)}
              style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 4 }}
              aria-label="Close notifications"
            >
              <X size={16} />
            </button>
          </div>

          {notifications.length === 0 ? (
            <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--eze-muted)' }}>
              No notifications yet. Once you run <code>supabase/notifications_and_connect.sql</code>{' '}
              in Supabase SQL Editor, every work assignment, vendor confirmation, payout, and new
              booking will push here in real time.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {notifications.map((n) => (
                <div
                  key={n.id}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 14,
                    background: n.is_read ? 'var(--eze-cream)' : '#fdf2f8',
                    border: n.is_read
                      ? '1px solid var(--eze-border)'
                      : '1.5px solid rgba(225, 29, 116, 0.35)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      {!n.is_read && (
                        <span
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            background: '#E11D74',
                            display: 'inline-block',
                          }}
                        />
                      )}
                      <strong style={{ fontSize: '0.88rem', color: 'var(--eze-charcoal)' }}>
                        {n.title}
                      </strong>
                    </div>
                    {n.message && (
                      <div style={{ fontSize: '0.8rem', color: 'var(--eze-muted)', marginTop: 3 }}>
                        {n.message}
                      </div>
                    )}
                    <div style={{ fontSize: '0.72rem', color: 'var(--eze-muted)', marginTop: 4 }}>
                      {new Date(n.created_at).toLocaleString('en-IN')}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    {!n.is_read && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onMarkRead?.(n.id)}
                      >
                        Mark Read
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        onSelectNotification?.(n);
                        setOpen(false);
                      }}
                    >
                      Open <ArrowRight size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
