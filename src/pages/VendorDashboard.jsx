import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Briefcase,
  LayoutDashboard,
  CalendarCheck2,
  IndianRupee,
  ClipboardList,
  UserCog,
  MapPin,
  Phone,
  CheckCircle2,
  LogOut,
  RefreshCw,
  Wallet,
  Sparkles,
  Clock,
  Save,
  ShieldCheck,
  Eye,
  EyeOff,
  Lock,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  fetchVendorProfileAndAssignments,
  updateVendorBookingProgress,
  updateOwnVendorProfile,
} from '../services/vendorStore';
import { formatIndianDate, formatPriceINR } from '../config/businessConfig';
import {
  useSessionSecurity,
  maskBankAccount,
  maskUpiId,
  validateIndianBankAccount,
  validateIndianIfsc,
  validateUpiId,
} from '../hooks/useSessionSecurity';
import SecurityReauthModal from '../components/SecurityReauthModal';
import PortalNotificationsPanel from '../components/PortalNotificationsPanel';
import {
  fetchPortalNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  subscribePortalNotifications,
} from '../services/notificationStore';

function getPillClass(status) {
  const s = String(status || '').toLowerCase();
  if (s === 'paid' || s === 'confirmed' || s === 'accepted' || s === 'active') {
    return 'status-pill status-pill--confirmed';
  }
  if (s === 'completed' || s === 'in progress') {
    return 'status-pill status-pill--completed';
  }
  if (s === 'cancelled' || s === 'declined' || s === 'suspended') {
    return 'status-pill status-pill--cancelled';
  }
  return 'status-pill status-pill--pending';
}

export default function VendorDashboard() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [vendor, setVendor] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bookingFilter, setBookingFilter] = useState('All');
  const [workNotes, setWorkNotes] = useState({});
  const [msg, setMsg] = useState({ type: '', text: '' });

  // Editable vendor profile & secured bank/UPI details
  const [profileForm, setProfileForm] = useState({
    contact_name: '',
    phone: '',
    service_cities: '',
    specialties: '',
    upi_id: '',
    bank_account_holder: '',
    bank_name: '',
    bank_account_number: '',
    confirm_bank_account_number: '',
    bank_ifsc: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [revealBank, setRevealBank] = useState(false);
  const [reauthOpen, setReauthOpen] = useState(false);

  // 15-minute inactivity auto-logout for financial security
  const { showWarning, secondsLeft, staySignedIn } = useSessionSecurity({
    idleMinutes: 15,
    warningSeconds: 60,
    enabled: Boolean(user),
    onTimeout: async () => {
      await signOut();
      navigate('/vendor/login', { replace: true });
    },
  });

  const loadVendorData = async () => {
    setLoading(true);
    const res = await fetchVendorProfileAndAssignments(user?.id);
    setVendor(res.vendor);
    setBookings(res.bookings);
    setAssignments(res.assignments);
    setPayouts(res.payouts);
    if (res.vendor) {
      const nList = await fetchPortalNotifications({
        role: 'vendor',
        vendorId: res.vendor.id,
        limit: 40,
      });
      setNotifications(nList);
      setProfileForm({
        contact_name: res.vendor.contact_name || '',
        phone: res.vendor.phone || '',
        service_cities: (res.vendor.service_cities || []).join(', '),
        specialties: (res.vendor.specialties || []).join(', '),
        upi_id: res.vendor.upi_id || '',
        bank_account_holder: res.vendor.bank_account_holder || '',
        bank_name: res.vendor.bank_name || '',
        bank_account_number: res.vendor.bank_account_number || '',
        confirm_bank_account_number: res.vendor.bank_account_number || '',
        bank_ifsc: res.vendor.bank_ifsc || '',
      });
    }
    setLoading(false);
  };

  useEffect(() => {
    if (user?.id) loadVendorData();
  }, [user]);

  useEffect(() => {
    if (!vendor?.id) return undefined;
    const unsub = subscribePortalNotifications({
      role: 'vendor',
      vendorId: vendor.id,
      onNewNotification: (notif) => {
        setNotifications((prev) =>
          prev.some((n) => n.id === notif.id) ? prev : [notif, ...prev]
        );
        setMsg({ type: 'ok', text: `New Notification: ${notif.title}` });
        loadVendorData();
      },
    });
    return unsub;
  }, [vendor?.id]);

  // Map latest active assignment per booking_id so each booking card shows the vendor's exact payout share
  const assignmentByBookingId = useMemo(() => {
    const map = new Map();
    assignments.forEach((a) => {
      if (!map.has(a.booking_id) && a.assignment_status !== 'Reassigned') {
        map.set(a.booking_id, a);
      }
    });
    return map;
  }, [assignments]);

  const finance = useMemo(() => {
    const totalCustomerBookingValue = bookings.reduce((s, b) => s + (Number(b.total) || 0), 0);

    // Vendor's own share per assigned booking: explicit vendor_payout_amount OR commission_rate% of booking total
    const commissionPct = Number(vendor?.commission_rate) || 0;
    const totalEventEarnings = bookings.reduce((sum, b) => {
      const assign = assignmentByBookingId.get(b.id);
      const explicit = Number(assign?.vendor_payout_amount) || 0;
      if (explicit > 0) return sum + explicit;
      if (commissionPct > 0 && Number(b.total) > 0) {
        return sum + Math.round((Number(b.total) * commissionPct) / 100);
      }
      return sum;
    }, 0);

    const monthlySalary = Number(vendor?.monthly_salary) || 0;
    const totalReceivedFromOwner = payouts
      .filter((p) => p.status === 'Paid')
      .reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const pendingScheduledPayouts = payouts
      .filter((p) => p.status === 'Pending')
      .reduce((s, p) => s + (Number(p.amount) || 0), 0);

    const totalEarnedAll = totalEventEarnings + monthlySalary;
    const balanceDueFromOwner = Math.max(0, totalEarnedAll - totalReceivedFromOwner);

    return {
      totalCustomerBookingValue,
      totalEventEarnings,
      monthlySalary,
      commissionPct,
      totalEarnedAll,
      totalReceivedFromOwner,
      pendingScheduledPayouts,
      balanceDueFromOwner,
      completedCount: bookings.filter((b) => b.booking_status === 'Completed').length,
      upcomingCount: bookings.filter(
        (b) => b.booking_status !== 'Completed' && b.booking_status !== 'Cancelled'
      ).length,
    };
  }, [bookings, vendor, assignmentByBookingId, payouts]);

  const filteredBookings = useMemo(() => {
    if (bookingFilter === 'All') return bookings;
    return bookings.filter((b) => b.booking_status === bookingFilter);
  }, [bookings, bookingFilter]);

  const getVendorShareForBooking = (booking) => {
    const assign = assignmentByBookingId.get(booking.id);
    const explicit = Number(assign?.vendor_payout_amount) || 0;
    if (explicit > 0) return explicit;
    const pct = Number(vendor?.commission_rate) || 0;
    if (pct > 0 && Number(booking.total) > 0) {
      return Math.round((Number(booking.total) * pct) / 100);
    }
    return 0;
  };

  const handleStatusUpdate = async (booking, nextBookingStatus, nextAssignStatus) => {
    setMsg({ type: '', text: '' });
    const latestAssign = assignmentByBookingId.get(booking.id);
    const notes = workNotes[booking.id] ?? latestAssign?.vendor_notes ?? '';
    const { error } = await updateVendorBookingProgress(
      booking.id,
      latestAssign?.id,
      nextBookingStatus,
      nextAssignStatus,
      notes
    );
    if (error) {
      setMsg({ type: 'error', text: error.message });
    } else {
      setMsg({
        type: 'ok',
        text: `Updated booking ${booking.booking_reference} (${nextAssignStatus}).`,
      });
      loadVendorData();
    }
  };

  const executeProfileSave = async () => {
    if (!vendor) return;
    setSavingProfile(true);
    setMsg({ type: '', text: '' });
    const { data, error } = await updateOwnVendorProfile(vendor.id, {
      contact_name: profileForm.contact_name,
      phone: profileForm.phone,
      service_cities: profileForm.service_cities
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      specialties: profileForm.specialties
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      upi_id: profileForm.upi_id,
      bank_account_holder: profileForm.bank_account_holder,
      bank_name: profileForm.bank_name,
      bank_account_number: profileForm.bank_account_number,
      bank_ifsc: profileForm.bank_ifsc,
    });
    if (error) setMsg({ type: 'error', text: error.message });
    else {
      if (data) setVendor(data);
      setMsg({
        type: 'ok',
        text: 'Profile & payout details updated securely. Bank/UPI changes are flagged for Owner verification before payout.',
      });
    }
    setSavingProfile(false);
    setReauthOpen(false);
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    if (!vendor) return;
    setMsg({ type: '', text: '' });

    const cleanAcc = String(profileForm.bank_account_number || '').replace(/\s+/g, '');
    const cleanConfirm = String(profileForm.confirm_bank_account_number || '').replace(/\s+/g, '');

    if (!validateUpiId(profileForm.upi_id)) {
      setMsg({ type: 'error', text: 'Invalid UPI ID format (example: yourname@oksbi).' });
      return;
    }
    if (!validateIndianBankAccount(cleanAcc)) {
      setMsg({ type: 'error', text: 'Bank Account Number must be 9 to 18 numeric digits.' });
      return;
    }
    if (cleanAcc && cleanAcc !== cleanConfirm) {
      setMsg({
        type: 'error',
        text: 'Bank Account Number and Confirm Account Number do not match. Please verify carefully.',
      });
      return;
    }
    if (cleanAcc && !profileForm.bank_ifsc.trim()) {
      setMsg({ type: 'error', text: 'Please enter the 11-character Indian IFSC code for your bank account.' });
      return;
    }
    if (!validateIndianIfsc(profileForm.bank_ifsc)) {
      setMsg({ type: 'error', text: 'Invalid IFSC code format (example: SBIN0001234).' });
      return;
    }

    // Require password re-authentication whenever bank or UPI details are modified!
    const bankOrUpiChanged =
      (profileForm.upi_id || '').trim().toLowerCase() !== (vendor.upi_id || '').trim().toLowerCase() ||
      cleanAcc !== (vendor.bank_account_number || '').trim() ||
      (profileForm.bank_ifsc || '').trim().toUpperCase() !== (vendor.bank_ifsc || '').trim().toUpperCase() ||
      (profileForm.bank_account_holder || '').trim() !== (vendor.bank_account_holder || '').trim();

    if (bankOrUpiChanged) {
      setReauthOpen(true);
      return;
    }

    executeProfileSave();
  };

  if (loading) {
    return (
      <div className="container" style={{ padding: '90px 20px', textAlign: 'center' }}>
        <p style={{ color: 'var(--eze-muted)', fontWeight: 600 }}>
          Loading your private vendor dashboard...
        </p>
      </div>
    );
  }

  if (!vendor) {
    return (
      <div className="container" style={{ padding: '72px 20px', maxWidth: 640 }}>
        <div className="card-panel" style={{ textAlign: 'center', padding: 36 }}>
          <Briefcase size={42} color="#7C3AED" style={{ margin: '0 auto 12px' }} />
          <h1 style={{ margin: '0 0 10px', fontSize: '1.6rem' }}>Vendor Partner Profile Pending Link</h1>
          <p style={{ color: 'var(--eze-muted)', fontSize: '0.92rem' }}>
            Your account has the <strong>vendor</strong> role, but no active vendor partner record is
            linked to your email yet. Ask the EZE EVENTS &amp; DECOR owner to add your exact login
            email in <strong>Admin → Vendors</strong>, then click Refresh below.
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 20 }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={loadVendorData}>
              <RefreshCw size={14} /> Check Again
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={async () => {
                await signOut();
                navigate('/vendor/login');
              }}
            >
              <LogOut size={14} /> Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const vendorNav = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard, badge: null },
    { id: 'bookings', label: 'My Bookings', icon: CalendarCheck2, badge: finance.upcomingCount || bookings.length },
    { id: 'earnings', label: 'Earnings & Salary', icon: IndianRupee, badge: payouts.length || null },
    { id: 'history', label: 'Assignment History', icon: ClipboardList, badge: assignments.length || null },
    { id: 'profile', label: 'Profile & UPI/Bank', icon: UserCog, badge: null },
  ];

  return (
    <div className="exec-admin-root">
      <div className="container">
        <div className="exec-admin-grid">
          {/* Private Vendor Executive Sidebar */}
          <aside className={`exec-sidebar ${mobileNavOpen ? 'is-mobile-open' : ''}`} aria-label="Vendor portal navigation">
            <div className="exec-sidebar__brand">
              <div className="exec-sidebar__emblem">V</div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <strong style={{ display: 'block', fontSize: '0.96rem', color: '#fff', lineHeight: 1.2 }}>
                  {vendor.business_name}
                </strong>
                <span style={{ fontSize: '0.72rem', color: '#fde68a', display: 'block' }}>
                  Verified Vendor Partner
                </span>
              </div>
              <button
                type="button"
                className="exec-sidebar__mobile-toggle"
                onClick={() => setMobileNavOpen((o) => !o)}
                aria-expanded={mobileNavOpen}
                aria-label={mobileNavOpen ? 'Close vendor menu' : 'Open vendor menu'}
              >
                {mobileNavOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>

            <div className="exec-sidebar__nav-body">
              <div className="exec-sidebar__group-label">Vendor Workspace</div>
              {vendorNav.map(({ id, label, icon: Icon, badge }) => (
                <button
                  key={id}
                  type="button"
                  className={`exec-nav-item ${activeTab === id ? 'active' : ''}`}
                  onClick={() => {
                    setActiveTab(id);
                    setMobileNavOpen(false);
                    setMsg({ type: '', text: '' });
                  }}
                >
                  <span className="exec-nav-item__left">
                    <Icon size={17} />
                    <span>{label}</span>
                  </span>
                  {badge !== null && badge !== 0 && <span className="exec-nav-pill">{badge}</span>}
                </button>
              ))}

              <div
                style={{
                  marginTop: 22,
                  paddingTop: 14,
                  borderTop: '1px solid rgba(255,255,255,0.1)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <button
                  type="button"
                  className="btn btn-ghost-light btn-sm"
                  style={{ width: '100%' }}
                  onClick={loadVendorData}
                >
                  <RefreshCw size={14} />
                  Refresh My Data
                </button>
                <button
                  type="button"
                  className="btn btn-ghost-light btn-sm"
                  style={{ width: '100%', borderColor: 'rgba(248, 113, 113, 0.45)', color: '#fecaca' }}
                  onClick={async () => {
                    await signOut();
                    navigate('/vendor/login');
                  }}
                >
                  <LogOut size={14} />
                  Sign Out
                </button>
              </div>
            </div>
          </aside>

          {/* Main Vendor Workspace */}
          <main className="exec-main">
            {/* Live Two-Way Vendor Notification Center */}
            <PortalNotificationsPanel
              portalLabel="Vendor"
              notifications={notifications}
              onMarkRead={async (id) => {
                await markNotificationRead(id);
                setNotifications((prev) =>
                  prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
                );
              }}
              onMarkAllRead={async () => {
                await markAllNotificationsRead({ role: 'vendor', vendorId: vendor.id });
                setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
              }}
              onSelectNotification={async (n) => {
                if (!n.is_read) {
                  await markNotificationRead(n.id);
                  setNotifications((prev) =>
                    prev.map((item) => (item.id === n.id ? { ...item, is_read: true } : item))
                  );
                }
                if (n.related_tab) {
                  setActiveTab(n.related_tab);
                }
              }}
            />

            {showWarning && (
              <div
                className="exec-surface"
                style={{
                  padding: '13px 18px',
                  background: '#fffbeb',
                  borderColor: '#f59e0b',
                  color: '#92400e',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  flexWrap: 'wrap',
                  fontWeight: 700,
                  fontSize: '0.86rem',
                }}
              >
                <span>
                  <Lock size={15} style={{ display: 'inline', marginRight: 6 }} />
                  For financial security, your Vendor session will auto-logout in {secondsLeft}s due to inactivity.
                </span>
                <button type="button" className="btn btn-primary btn-sm" onClick={staySignedIn}>
                  Stay Signed In
                </button>
              </div>
            )}

            {msg.text && (
              <div
                className="exec-surface"
                style={{
                  padding: '13px 18px',
                  background: msg.type === 'error' ? '#fef2f2' : '#f0fdf4',
                  color: msg.type === 'error' ? '#dc2626' : '#166534',
                  fontWeight: 700,
                  fontSize: '0.88rem',
                }}
              >
                {msg.text}
              </div>
            )}

            {/* 1. OVERVIEW */}
            {activeTab === 'overview' && (
              <>
                <div className="exec-hero-card">
                  <div>
                    <span className="exec-hero-eyebrow">
                      <Sparkles size={13} />
                      EZE Vendor Partner • Status: {vendor.status}
                    </span>
                    <h1 className="exec-hero-title">Welcome, {vendor.contact_name || vendor.business_name}</h1>
                    <p className="exec-hero-sub">
                      Service Cities: {(vendor.service_cities || []).join(', ') || 'Berhampur'} • Track
                      your assigned event bookings, customer package prices, your payout share, monthly
                      salary, and payments received from the owner.
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', position: 'relative', zIndex: 2 }}>
                    <button type="button" className="btn-gold-glamour" onClick={() => setActiveTab('bookings')}>
                      View My Bookings
                    </button>
                    <button type="button" className="btn btn-ghost-light btn-sm" onClick={() => setActiveTab('earnings')}>
                      Salary &amp; Payouts
                    </button>
                  </div>
                </div>

                {/* 4 Vendor Finance & Operations KPI Cards */}
                <div className="exec-kpi-grid">
                  <div
                    className="exec-kpi-card"
                    style={{ '--kpi-accent': 'linear-gradient(90deg, #7C3AED, #A855F7)', '--kpi-bg': '#F3E8FF', '--kpi-color': '#6D28D9' }}
                  >
                    <div className="exec-kpi-top">
                      <span className="exec-kpi-label">Assigned Events</span>
                      <div className="exec-kpi-icon"><CalendarCheck2 size={18} /></div>
                    </div>
                    <div className="exec-kpi-value">{bookings.length}</div>
                    <div className="exec-kpi-foot">
                      {finance.upcomingCount} active • {finance.completedCount} completed
                    </div>
                  </div>

                  <div
                    className="exec-kpi-card"
                    style={{ '--kpi-accent': 'linear-gradient(90deg, #E11D74, #FB7185)', '--kpi-bg': '#FCE7F3', '--kpi-color': '#BE125D' }}
                  >
                    <div className="exec-kpi-top">
                      <span className="exec-kpi-label">My Share + Salary</span>
                      <div className="exec-kpi-icon"><IndianRupee size={18} /></div>
                    </div>
                    <div className="exec-kpi-value">
                      {finance.totalEarnedAll > 0 ? formatPriceINR(finance.totalEarnedAll) : '₹0'}
                    </div>
                    <div className="exec-kpi-foot">
                      Jobs: {finance.totalEventEarnings > 0 ? formatPriceINR(finance.totalEventEarnings) : '₹0'}
                      {finance.monthlySalary > 0 ? ` • Salary: ${formatPriceINR(finance.monthlySalary)}` : ''}
                    </div>
                  </div>

                  <div
                    className="exec-kpi-card"
                    style={{ '--kpi-accent': 'linear-gradient(90deg, #16A34A, #4ADE80)', '--kpi-bg': '#DCFCE7', '--kpi-color': '#15803D' }}
                  >
                    <div className="exec-kpi-top">
                      <span className="exec-kpi-label">Received From Owner</span>
                      <div className="exec-kpi-icon"><Wallet size={18} /></div>
                    </div>
                    <div className="exec-kpi-value" style={{ color: '#15803D' }}>
                      {finance.totalReceivedFromOwner > 0 ? formatPriceINR(finance.totalReceivedFromOwner) : '₹0'}
                    </div>
                    <div className="exec-kpi-foot">{payouts.filter((p) => p.status === 'Paid').length} paid settlements</div>
                  </div>

                  <div
                    className="exec-kpi-card"
                    style={{ '--kpi-accent': 'linear-gradient(90deg, #F97316, #FDBA74)', '--kpi-bg': '#FFF2E6', '--kpi-color': '#C2410C' }}
                  >
                    <div className="exec-kpi-top">
                      <span className="exec-kpi-label">Balance Due</span>
                      <div className="exec-kpi-icon"><Clock size={18} /></div>
                    </div>
                    <div className="exec-kpi-value" style={{ color: '#C2410C' }}>
                      {finance.balanceDueFromOwner > 0 ? formatPriceINR(finance.balanceDueFromOwner) : '₹0'}
                    </div>
                    <div className="exec-kpi-foot">
                      Event Value Handled: {finance.totalCustomerBookingValue > 0 ? formatPriceINR(finance.totalCustomerBookingValue) : '₹0'}
                    </div>
                  </div>
                </div>

                {/* Recent Assigned Events & Recent Owner Payments */}
                <div className="grid-2">
                  <div className="exec-surface">
                    <div className="exec-surface__head">
                      <h2 className="exec-surface__title">Upcoming Assigned Events</h2>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setActiveTab('bookings')}>
                        All Events
                      </button>
                    </div>
                    {bookings.length === 0 ? (
                      <p style={{ color: 'var(--eze-muted)', fontSize: '0.9rem' }}>
                        No events assigned yet. Only bookings assigned to you by the owner appear here.
                      </p>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {bookings.slice(0, 4).map((b) => (
                          <div
                            key={b.id}
                            style={{
                              padding: 12,
                              borderRadius: 14,
                              background: 'var(--eze-cream)',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: 10,
                            }}
                          >
                            <div>
                              <strong>{b.booking_reference}</strong> — {b.city}
                              <div style={{ fontSize: '0.78rem', color: 'var(--eze-muted)' }}>
                                {formatIndianDate(b.event_date)} • {b.event_time}
                              </div>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                              <strong style={{ color: 'var(--eze-pink-dark)', display: 'block', fontSize: '0.9rem' }}>
                                My Share: {getVendorShareForBooking(b) > 0 ? formatPriceINR(getVendorShareForBooking(b)) : 'TBD'}
                              </strong>
                              <span className={getPillClass(b.booking_status)}>{b.booking_status}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="exec-surface">
                    <div className="exec-surface__head">
                      <h2 className="exec-surface__title">Recent Payments From Owner</h2>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setActiveTab('earnings')}>
                        Full Ledger
                      </button>
                    </div>
                    {payouts.length === 0 ? (
                      <p style={{ color: 'var(--eze-muted)', fontSize: '0.9rem' }}>
                        No salary or event payouts recorded by the owner yet.
                      </p>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {payouts.slice(0, 4).map((p) => (
                          <div
                            key={p.id}
                            style={{
                              padding: 12,
                              borderRadius: 14,
                              background: 'var(--eze-cream)',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                            }}
                          >
                            <div>
                              <strong>{p.payout_type}</strong>
                              <div style={{ fontSize: '0.78rem', color: 'var(--eze-muted)' }}>
                                {formatIndianDate(p.paid_at)} • {p.payment_mode}
                                {p.booking_reference ? ` • ${p.booking_reference}` : ''}
                              </div>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                              <strong style={{ color: '#15803D', display: 'block' }}>
                                {formatPriceINR(p.amount)}
                              </strong>
                              <span className={getPillClass(p.status)}>{p.status}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}

            {/* 2. MY ASSIGNED BOOKINGS (WITH BOOKING PRICES & VENDOR'S OWN SHARE) */}
            {activeTab === 'bookings' && (
              <div className="exec-surface">
                <div className="exec-surface__head">
                  <div>
                    <h1 className="exec-surface__title" style={{ fontSize: '1.45rem' }}>
                      My Assigned Bookings ({filteredBookings.length})
                    </h1>
                    <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--eze-muted)' }}>
                      View authorised event details, customer booking value, and your own payout amount for each job.
                    </p>
                  </div>
                  <div className="chip-row">
                    {['All', 'Pending confirmation', 'Confirmed', 'Completed'].map((st) => (
                      <button
                        key={st}
                        type="button"
                        className={`chip ${bookingFilter === st ? 'active' : ''}`}
                        onClick={() => setBookingFilter(st)}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredBookings.length === 0 ? (
                  <p style={{ color: 'var(--eze-muted)' }}>No assigned bookings in this status.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    {filteredBookings.map((b) => {
                      const assign = assignmentByBookingId.get(b.id);
                      const myShare = getVendorShareForBooking(b);
                      return (
                        <article
                          key={b.id}
                          style={{
                            padding: 20,
                            borderRadius: 18,
                            background: 'var(--eze-cream)',
                            border: '1px solid var(--eze-border)',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                <strong style={{ fontSize: '1.1rem', color: 'var(--eze-pink-dark)' }}>
                                  {b.booking_reference}
                                </strong>
                                <span className={getPillClass(b.booking_status)}>{b.booking_status}</span>
                                {assign?.assignment_status && (
                                  <span className={getPillClass(assign.assignment_status)}>
                                    Job: {assign.assignment_status}
                                  </span>
                                )}
                              </div>
                              <div style={{ marginTop: 6, fontSize: '0.9rem', fontWeight: 600 }}>
                                Customer: {b.customer_name} •{' '}
                                <a href={`tel:${b.customer_phone}`} style={{ color: 'var(--eze-purple)' }}>
                                  <Phone size={13} style={{ display: 'inline', marginRight: 4 }} />
                                  {b.customer_phone}
                                </a>
                              </div>
                              <div style={{ fontSize: '0.86rem', marginTop: 4 }}>
                                <strong>Date &amp; Slot:</strong> {formatIndianDate(b.event_date)} • {b.event_time}
                              </div>
                              <div style={{ fontSize: '0.86rem', color: 'var(--eze-muted)', marginTop: 3 }}>
                                <MapPin size={14} style={{ display: 'inline', marginRight: 4 }} />
                                {b.address}, {b.city} — {b.pincode}
                              </div>
                            </div>

                            {/* Pricing Breakdown Box: Customer Price vs Vendor's Own Amount */}
                            <div
                              style={{
                                background: '#fff',
                                padding: '12px 16px',
                                borderRadius: 14,
                                border: '1px solid var(--eze-border)',
                                minWidth: 210,
                              }}
                            >
                              <div style={{ fontSize: '0.75rem', color: 'var(--eze-muted)', fontWeight: 700 }}>
                                CUSTOMER BOOKING PRICE
                              </div>
                              <div style={{ fontSize: '1.05rem', fontWeight: 800 }}>
                                {formatPriceINR(b.total)}{' '}
                                <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--eze-muted)' }}>
                                  ({b.payment_method?.toUpperCase()} • {b.payment_status})
                                </span>
                              </div>
                              <div
                                style={{
                                  marginTop: 8,
                                  paddingTop: 8,
                                  borderTop: '1px dashed var(--eze-border)',
                                  fontSize: '0.75rem',
                                  color: '#15803D',
                                  fontWeight: 800,
                                }}
                              >
                                MY VENDOR PAYOUT AMOUNT
                              </div>
                              <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#15803D' }}>
                                {myShare > 0 ? formatPriceINR(myShare) : 'Set by Owner'}
                              </div>
                            </div>
                          </div>

                          {/* Booked Items Table */}
                          <div style={{ marginTop: 14, background: '#fff', borderRadius: 12, padding: 12 }}>
                            <strong style={{ fontSize: '0.82rem', color: 'var(--eze-purple)' }}>
                              DECORATION ITEMS TO DELIVER
                            </strong>
                            <ul style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: '0.86rem' }}>
                              {(b.booking_items || []).map((it, idx) => (
                                <li key={idx} style={{ marginBottom: 4 }}>
                                  <strong>{it.product_name}</strong> ({it.category_name}
                                  {it.subcategory_name ? ` → ${it.subcategory_name}` : ''}) × {it.quantity} —{' '}
                                  <strong>{formatPriceINR(it.price_snapshot)}</strong>
                                </li>
                              ))}
                            </ul>
                            {b.customization_notes && (
                              <div style={{ marginTop: 8, fontSize: '0.84rem', color: '#9a3412', background: '#fff7ed', padding: '8px 10px', borderRadius: 8 }}>
                                <strong>Customer Customisation Notes:</strong> {b.customization_notes}
                              </div>
                            )}
                          </div>

                          {/* Vendor Progress Notes & Permitted Status Actions */}
                          <div style={{ marginTop: 14, display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
                            <input
                              className="form-input"
                              style={{ flex: '1 1 240px', padding: '8px 12px', fontSize: '0.84rem' }}
                              placeholder="Add your setup / arrival notes for the owner..."
                              value={workNotes[b.id] ?? assign?.vendor_notes ?? ''}
                              onChange={(e) =>
                                setWorkNotes((prev) => ({ ...prev, [b.id]: e.target.value }))
                              }
                            />
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleStatusUpdate(b, 'Confirmed', 'Accepted')}
                            >
                              Accept &amp; Confirm
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleStatusUpdate(b, 'Confirmed', 'In Progress')}
                            >
                              In Progress
                            </button>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => handleStatusUpdate(b, 'Completed', 'Completed')}
                            >
                              <CheckCircle2 size={14} /> Mark Completed
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              style={{ color: '#dc2626', borderColor: 'rgba(220, 38, 38, 0.3)' }}
                              onClick={() => handleStatusUpdate(b, null, 'Declined')}
                            >
                              Decline Job
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* 3. MY EARNINGS, SALARY & PAYOUTS FROM OWNER */}
            {activeTab === 'earnings' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                <div className="exec-surface">
                  <div className="exec-surface__head">
                    <h1 className="exec-surface__title">My Earnings, Salary &amp; Owner Payments</h1>
                  </div>
                  <div className="grid-4">
                    <div style={{ padding: 16, borderRadius: 16, background: 'var(--eze-cream)' }}>
                      <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--eze-muted)' }}>MONTHLY SALARY</div>
                      <div style={{ fontSize: '1.45rem', fontWeight: 800, marginTop: 4 }}>
                        {finance.monthlySalary > 0 ? formatPriceINR(finance.monthlySalary) : '₹0'}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--eze-muted)' }}>
                        Commission rate: {finance.commissionPct}%
                      </div>
                    </div>
                    <div style={{ padding: 16, borderRadius: 16, background: 'var(--eze-cream)' }}>
                      <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--eze-muted)' }}>EVENT EARNINGS</div>
                      <div style={{ fontSize: '1.45rem', fontWeight: 800, marginTop: 4, color: 'var(--eze-purple)' }}>
                        {finance.totalEventEarnings > 0 ? formatPriceINR(finance.totalEventEarnings) : '₹0'}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--eze-muted)' }}>Across {bookings.length} jobs</div>
                    </div>
                    <div style={{ padding: 16, borderRadius: 16, background: '#f0fdf4' }}>
                      <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#166534' }}>PAID BY OWNER</div>
                      <div style={{ fontSize: '1.45rem', fontWeight: 800, marginTop: 4, color: '#15803D' }}>
                        {finance.totalReceivedFromOwner > 0 ? formatPriceINR(finance.totalReceivedFromOwner) : '₹0'}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#166534' }}>Verified settlements</div>
                    </div>
                    <div style={{ padding: 16, borderRadius: 16, background: '#fff7ed' }}>
                      <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9a3412' }}>BALANCE RECEIVABLE</div>
                      <div style={{ fontSize: '1.45rem', fontWeight: 800, marginTop: 4, color: '#c2410c' }}>
                        {finance.balanceDueFromOwner > 0 ? formatPriceINR(finance.balanceDueFromOwner) : '₹0'}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#9a3412' }}>Pending from owner</div>
                    </div>
                  </div>
                </div>

                <div className="exec-surface">
                  <div className="exec-surface__head">
                    <h2 className="exec-surface__title">Salary &amp; Payout Ledger From Owner ({payouts.length})</h2>
                  </div>
                  {payouts.length === 0 ? (
                    <p style={{ color: 'var(--eze-muted)' }}>
                      No salary or event payouts have been logged by the owner yet.
                    </p>
                  ) : (
                    <div className="data-table-wrap">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Date</th>
                            <th>Payout Type</th>
                            <th>Booking Ref</th>
                            <th>Mode &amp; UTR/Ref</th>
                            <th>Amount (₹)</th>
                            <th>Status</th>
                            <th>Owner Notes</th>
                          </tr>
                        </thead>
                        <tbody>
                          {payouts.map((p) => (
                            <tr key={p.id}>
                              <td>{formatIndianDate(p.paid_at)}</td>
                              <td><strong>{p.payout_type}</strong></td>
                              <td>{p.booking_reference || '—'}</td>
                              <td>
                                {p.payment_mode}
                                {p.transaction_ref && (
                                  <div style={{ fontSize: '0.74rem', color: 'var(--eze-muted)', fontFamily: 'monospace' }}>
                                    {p.transaction_ref}
                                  </div>
                                )}
                              </td>
                              <td><strong style={{ color: '#15803D' }}>{formatPriceINR(p.amount)}</strong></td>
                              <td><span className={getPillClass(p.status)}>{p.status}</span></td>
                              <td>{p.notes || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 4. ASSIGNMENT HISTORY */}
            {activeTab === 'history' && (
              <div className="exec-surface">
                <div className="exec-surface__head">
                  <h1 className="exec-surface__title">Assignment History ({assignments.length})</h1>
                </div>
                {assignments.length === 0 ? (
                  <p style={{ color: 'var(--eze-muted)' }}>No assignment history yet.</p>
                ) : (
                  <div className="data-table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Booking Ref</th>
                          <th>Event Date &amp; City</th>
                          <th>Customer Total</th>
                          <th>My Payout Share</th>
                          <th>Job Status</th>
                          <th>Assigned On</th>
                        </tr>
                      </thead>
                      <tbody>
                        {assignments.map((a) => (
                          <tr key={a.id}>
                            <td><strong>{a.bookings?.booking_reference || String(a.booking_id).slice(0, 8)}</strong></td>
                            <td>
                              {formatIndianDate(a.bookings?.event_date)} • {a.bookings?.city || '—'}
                            </td>
                            <td>{a.bookings?.total ? formatPriceINR(a.bookings.total) : '—'}</td>
                            <td>
                              <strong style={{ color: '#15803D' }}>
                                {Number(a.vendor_payout_amount) > 0
                                  ? formatPriceINR(a.vendor_payout_amount)
                                  : 'Standard'}
                              </strong>
                            </td>
                            <td><span className={getPillClass(a.assignment_status)}>{a.assignment_status}</span></td>
                            <td>{formatIndianDate(a.assigned_at)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* 5. VENDOR PROFILE & SECURED UPI / BANK ACCOUNT DETAILS */}
            {activeTab === 'profile' && (
              <form className="exec-surface" onSubmit={handleSaveProfile}>
                <div className="exec-surface__head">
                  <div>
                    <h1 className="exec-surface__title">My Vendor Profile &amp; Secured Payout Details</h1>
                    <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--eze-muted)' }}>
                      Bank account &amp; UPI changes require password re-authentication and are logged for Owner verification.
                    </p>
                  </div>
                  <span
                    className={`status-pill ${
                      vendor.payout_details_verified ? 'status-pill--confirmed' : 'status-pill--pending'
                    }`}
                  >
                    <ShieldCheck size={14} />
                    {vendor.payout_details_verified
                      ? 'Payout Account Verified by Owner'
                      : 'Pending Owner Verification'}
                  </span>
                </div>

                {/* Masked Saved Payout Summary Box */}
                <div
                  style={{
                    padding: 16,
                    borderRadius: 16,
                    background: 'var(--grad-soft-festive)',
                    border: '1px solid var(--eze-border-warm)',
                    marginBottom: 20,
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <div style={{ fontSize: '0.86rem' }}>
                    <div style={{ fontWeight: 800, color: 'var(--eze-purple)', fontSize: '0.74rem', textTransform: 'uppercase', marginBottom: 4 }}>
                      Current Saved Payout Destination (Masked for Privacy)
                    </div>
                    <div>
                      <strong>UPI ID:</strong>{' '}
                      {revealBank ? vendor.upi_id || 'Not added' : maskUpiId(vendor.upi_id)}
                      {'  •  '}
                      <strong>Bank A/C:</strong>{' '}
                      {revealBank
                        ? vendor.bank_account_number || 'Not added'
                        : maskBankAccount(vendor.bank_account_number)}
                      {vendor.bank_ifsc ? ` (${vendor.bank_ifsc})` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setRevealBank((v) => !v)}
                  >
                    {revealBank ? <EyeOff size={14} /> : <Eye size={14} />}
                    {revealBank ? 'Hide Numbers' : 'Reveal'}
                  </button>
                </div>

                <div className="form-grid">
                  <div className="form-field">
                    <label className="form-label">Business Name (Owner Locked)</label>
                    <input className="form-input" value={vendor.business_name} disabled />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Registered Email (Owner Locked)</label>
                    <input className="form-input" value={vendor.email} disabled />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Contact Person Name</label>
                    <input
                      className="form-input"
                      value={profileForm.contact_name}
                      onChange={(e) => setProfileForm({ ...profileForm, contact_name: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Mobile Number (+91)</label>
                    <input
                      className="form-input"
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Service Cities (comma separated)</label>
                    <input
                      className="form-input"
                      value={profileForm.service_cities}
                      onChange={(e) => setProfileForm({ ...profileForm, service_cities: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Decoration Specialties</label>
                    <input
                      className="form-input"
                      value={profileForm.specialties}
                      onChange={(e) => setProfileForm({ ...profileForm, specialties: e.target.value })}
                    />
                  </div>

                  {/* Secured Financial Payout Section */}
                  <div className="form-field form-field--full" style={{ paddingTop: 12, borderTop: '1px solid var(--eze-border)' }}>
                    <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--eze-pink-dark)' }}>
                      <Lock size={15} /> Secured Bank Account &amp; UPI Details (Password Required to Modify)
                    </strong>
                  </div>

                  <div className="form-field">
                    <label className="form-label">UPI ID (e.g., name@oksbi / name@ybl)</label>
                    <input
                      className="form-input"
                      value={profileForm.upi_id}
                      onChange={(e) => setProfileForm({ ...profileForm, upi_id: e.target.value.trim() })}
                      placeholder="yourname@upi"
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Account Holder Name (As per Bank Passbook)</label>
                    <input
                      className="form-input"
                      value={profileForm.bank_account_holder}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, bank_account_holder: e.target.value })
                      }
                      placeholder="Full legal account holder name"
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Bank Name</label>
                    <input
                      className="form-input"
                      value={profileForm.bank_name}
                      onChange={(e) => setProfileForm({ ...profileForm, bank_name: e.target.value })}
                      placeholder="e.g., State Bank of India, HDFC Bank"
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">IFSC Code (11 characters)</label>
                    <input
                      className="form-input"
                      maxLength={11}
                      value={profileForm.bank_ifsc}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, bank_ifsc: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') })
                      }
                      placeholder="SBIN0001234"
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Bank Account Number (9–18 digits)</label>
                    <input
                      type={revealBank ? 'text' : 'password'}
                      className="form-input"
                      maxLength={18}
                      value={profileForm.bank_account_number}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          bank_account_number: e.target.value.replace(/\D/g, ''),
                        })
                      }
                      placeholder="Enter account number"
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Re-enter / Confirm Account Number</label>
                    <input
                      type="text"
                      className="form-input"
                      maxLength={18}
                      value={profileForm.confirm_bank_account_number}
                      onChange={(e) =>
                        setProfileForm({
                          ...profileForm,
                          confirm_bank_account_number: e.target.value.replace(/\D/g, ''),
                        })
                      }
                      placeholder="Re-enter to prevent typos"
                    />
                  </div>
                </div>
                <button type="submit" className="btn btn-primary" style={{ marginTop: 18 }} disabled={savingProfile}>
                  <Save size={16} />
                  {savingProfile ? 'Saving Securely...' : 'Save Profile & Payout Details'}
                </button>
              </form>
            )}
          </main>
        </div>
      </div>

      <SecurityReauthModal
        open={reauthOpen}
        title="Verify Password to Update Bank / UPI"
        description="Because you are changing your Bank Account or UPI ID, please re-enter your vendor password. Your account will be re-verified by the EZE Events owner before your next payout."
        actionSummary={`UPI: ${profileForm.upi_id || '—'} • Bank A/C: ${maskBankAccount(profileForm.bank_account_number)} • IFSC: ${profileForm.bank_ifsc || '—'}`}
        userEmail={vendor.email || user?.email || ''}
        onConfirm={executeProfileSave}
        onClose={() => setReauthOpen(false)}
      />
    </div>
  );
}
