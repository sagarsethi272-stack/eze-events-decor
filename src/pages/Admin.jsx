import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarCheck2,
  Package,
  FolderTree,
  Users,
  Briefcase,
  CreditCard,
  BarChart3,
  Settings,
  Search,
  Plus,
  Image as ImageIcon,
  MessageSquareHeart,
  ExternalLink,
  RefreshCw,
  CheckCircle2,
  Sparkles,
  IndianRupee,
  Clock,
  Star,
  MessageCircle,
  Eye,
  EyeOff,
  ShieldCheck,
  Lock,
  AlertTriangle,
  Menu,
  Upload,
  QrCode,
  X,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { useProducts } from '../context/ProductContext';
import ProductManagement from '../components/admin/ProductManagement';
import CategoryManagement from '../components/admin/CategoryManagement';
import BannerSlideManager from '../components/admin/BannerSlideManager';
import SafeSubcategoryQueue from '../components/admin/SafeSubcategoryQueue';
import SecurityReauthModal from '../components/SecurityReauthModal';
import UpiPaymentCard from '../components/UpiPaymentCard';
import PortalNotificationsPanel from '../components/PortalNotificationsPanel';
import {
  fetchPortalNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  subscribePortalNotifications,
} from '../services/notificationStore';
import {
  useSessionSecurity,
  maskBankAccount,
  maskUpiId,
} from '../hooks/useSessionSecurity';
import {
  BOOKING_STATUSES,
  PAYMENT_STATUSES,
  fetchAllBookingsAdmin,
  updateBookingStatusAdmin,
  updatePaymentStatusAdmin,
} from '../services/bookingStore';
import {
  fetchAllVendorsAdmin,
  fetchAllVendorPayoutsAdmin,
  fetchAllVendorAssignmentsAdmin,
  createOrInviteVendorAdmin,
  updateVendorAdmin,
  updateVendorStatusAdmin,
  verifyVendorPayoutDetailsAdmin,
  fetchSecurityAuditLogAdmin,
  assignVendorToBookingAdmin,
  updateAssignmentPayoutAdmin,
  recordVendorPayoutAdmin,
  updateVendorPayoutStatusAdmin,
} from '../services/vendorStore';
import {
  BUSINESS_CONFIG,
  formatIndianDate,
  formatPriceINR,
  buildWhatsAppUrl,
} from '../config/businessConfig';

function getStatusPillClass(status) {
  const s = String(status || '').toLowerCase();
  if (s.includes('confirm') || s === 'paid' || s === 'active' || s === 'quoted') {
    return 'status-pill status-pill--confirmed';
  }
  if (s === 'completed' || s === 'closed' || s === 'contacted') {
    return 'status-pill status-pill--completed';
  }
  if (s === 'cancelled' || s === 'failed' || s === 'suspended') {
    return 'status-pill status-pill--cancelled';
  }
  return 'status-pill status-pill--pending';
}

export default function Admin() {
  const navigate = useNavigate();
  const { user, profile, signOut } = useAuth();
  const { categories, products, unassignedProducts, uploadDecorImage } = useProducts();

  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [bookings, setBookings] = useState([]);
  const [paymentRefByBookingId, setPaymentRefByBookingId] = useState({});
  const [uploadingQr, setUploadingQr] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [vendorPayouts, setVendorPayouts] = useState([]);
  const [vendorAssignments, setVendorAssignments] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [securityLogs, setSecurityLogs] = useState([]);
  const [revealedVendorIds, setRevealedVendorIds] = useState({});
  const [pendingSecureAction, setPendingSecureAction] = useState(null);
  const [bookingVendorShares, setBookingVendorShares] = useState({});
  const [enquiries, setEnquiries] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const {
    showWarning: idleWarning,
    secondsLeft: idleSecondsLeft,
    staySignedIn,
  } = useSessionSecurity({
    idleMinutes: 15,
    warningSeconds: 60,
    enabled: Boolean(user),
    onTimeout: async () => {
      await signOut();
      navigate('/admin/login', { replace: true });
    },
  });

  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState('All');
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [paymentFilter, setPaymentFilter] = useState('All');
  const [customerSearch, setCustomerSearch] = useState('');
  const [actionMsg, setActionMsg] = useState({ type: '', text: '' });

  // Vendor invite form (including Monthly Salary & Commission %)
  const [vendorForm, setVendorForm] = useState({
    business_name: '',
    contact_name: '',
    email: '',
    phone: '',
    service_cities: 'Berhampur, Bhubaneswar',
    specialties: 'Birthday, Romantic, Wedding',
    monthly_salary: 0,
    commission_rate: 0,
  });

  // Owner -> Vendor Payout / Salary Form
  const [payoutForm, setPayoutForm] = useState({
    vendor_id: '',
    payout_type: 'Event Payout',
    booking_reference: '',
    amount: '',
    payment_mode: 'UPI',
    transaction_ref: '',
    status: 'Paid',
    notes: '',
  });

  // Business Settings & Owner Receiving Account (synced with Supabase site_settings)
  const [settingsForm, setSettingsForm] = useState({
    businessName: BUSINESS_CONFIG.name,
    location: BUSINESS_CONFIG.location,
    phone: BUSINESS_CONFIG.phoneDisplay,
    whatsapp: BUSINESS_CONFIG.whatsappDisplay,
    email: BUSINESS_CONFIG.email,
    serviceArea: BUSINESS_CONFIG.serviceAreaDisclaimer,
    serviceCities: BUSINESS_CONFIG.serviceCities.join(', '),
    ownerUpiId: '',
    ownerUpiName: BUSINESS_CONFIG.name,
    ownerQrUrl: '',
    ownerAccountHolder: '',
    ownerBankName: '',
    ownerBankIfsc: '',
    razorpayAccountEmail: '',
  });

  const showToast = (text, type = 'ok') => {
    setActionMsg({ type, text });
  };

  const loadAdminData = async () => {
    setRefreshing(true);
    const [bList, vList, pList, aList, sLogs, nList] = await Promise.all([
      fetchAllBookingsAdmin(),
      fetchAllVendorsAdmin(),
      fetchAllVendorPayoutsAdmin(),
      fetchAllVendorAssignmentsAdmin(),
      fetchSecurityAuditLogAdmin(60),
      fetchPortalNotifications({ role: 'admin', limit: 40 }),
    ]);
    setBookings(bList);
    setVendors(vList);
    setVendorPayouts(pList);
    setVendorAssignments(aList);
    setSecurityLogs(sLogs);
    setNotifications(nList);

    if (isSupabaseConfigured && supabase) {
      const [{ data: profs }, { data: enqs }, { data: revs }, { data: settingRow }, { data: payRows }] =
        await Promise.all([
          supabase.from('profiles').select('*').order('created_at', { ascending: false }),
          supabase.from('custom_enquiries').select('*').order('created_at', { ascending: false }).limit(50),
          supabase.from('verified_reviews').select('*').order('created_at', { ascending: false }).limit(50),
          supabase.from('site_settings').select('value').eq('key', 'business_profile').maybeSingle(),
          supabase.from('payments').select('booking_id, gateway_payment_id, gateway_provider'),
        ]);
      if (profs) setCustomers(profs);
      if (enqs) setEnquiries(enqs);
      if (revs) setReviews(revs);
      if (settingRow?.value) {
        setSettingsForm((prev) => ({ ...prev, ...settingRow.value }));
      }
      if (Array.isArray(payRows)) {
        const refMap = {};
        payRows.forEach((row) => {
          if (row.booking_id && row.gateway_payment_id) {
            refMap[row.booking_id] = row.gateway_payment_id;
          }
        });
        setPaymentRefByBookingId(refMap);
      }
    }
    setRefreshing(false);
  };

  useEffect(() => {
    loadAdminData();
    const unsub = subscribePortalNotifications({
      role: 'admin',
      onNewNotification: (notif) => {
        setNotifications((prev) =>
          prev.some((n) => n.id === notif.id) ? prev : [notif, ...prev]
        );
        showToast(`New Alert: ${notif.title}`);
        loadAdminData();
      },
    });
    return unsub;
  }, []);

  const latestAssignmentByBookingId = useMemo(() => {
    const map = new Map();
    vendorAssignments.forEach((a) => {
      if (!map.has(a.booking_id)) {
        map.set(a.booking_id, a);
      }
    });
    return map;
  }, [vendorAssignments]);

  const stats = useMemo(() => {
    const totalBookings = bookings.length;
    const pendingBookings = bookings.filter((b) => b.booking_status === 'Pending confirmation').length;
    const confirmedBookings = bookings.filter((b) => b.booking_status === 'Confirmed').length;
    const completedBookings = bookings.filter((b) => b.booking_status === 'Completed').length;
    const cancelledBookings = bookings.filter((b) => b.booking_status === 'Cancelled').length;
    const verifiedRevenue = bookings
      .filter((b) => b.payment_status === 'Paid')
      .reduce((sum, b) => sum + (Number(b.total) || 0), 0);
    const pendingRevenue = bookings
      .filter((b) => b.payment_status === 'Pending' && b.booking_status !== 'Cancelled')
      .reduce((sum, b) => sum + (Number(b.total) || 0), 0);
    const newEnquiries = enquiries.filter((e) => e.status === 'New').length;
    const pendingReviews = reviews.filter((r) => !r.is_published).length;

    return {
      totalBookings,
      pendingBookings,
      confirmedBookings,
      completedBookings,
      cancelledBookings,
      verifiedRevenue,
      pendingRevenue,
      customerCount: customers.filter((c) => c.role === 'customer').length,
      newEnquiries,
      pendingReviews,
    };
  }, [bookings, customers, enquiries, reviews]);

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      if (bookingStatusFilter !== 'All' && b.booking_status !== bookingStatusFilter) return false;
      if (!bookingSearch.trim()) return true;
      const q = bookingSearch.toLowerCase();
      return (
        b.booking_reference?.toLowerCase().includes(q) ||
        b.customer_name?.toLowerCase().includes(q) ||
        b.customer_phone?.toLowerCase().includes(q) ||
        b.city?.toLowerCase().includes(q)
      );
    });
  }, [bookings, bookingSearch, bookingStatusFilter]);

  const filteredPayments = useMemo(() => {
    if (paymentFilter === 'All') return bookings;
    return bookings.filter((b) => b.payment_status === paymentFilter);
  }, [bookings, paymentFilter]);

  const filteredCustomers = useMemo(() => {
    if (!customerSearch.trim()) return customers;
    const q = customerSearch.toLowerCase();
    return customers.filter(
      (c) =>
        c.name?.toLowerCase().includes(q) ||
        c.email?.toLowerCase().includes(q) ||
        c.phone?.toLowerCase().includes(q)
    );
  }, [customers, customerSearch]);

  const categoryBookingCounts = useMemo(() => {
    const map = new Map();
    bookings.forEach((b) => {
      (b.booking_items || []).forEach((item) => {
        const key = item.category_name || item.category_slug || 'Celebration Decor';
        map.set(key, (map.get(key) || 0) + (item.quantity || 1));
      });
    });
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [bookings]);

  const handleBookingStatusChange = async (bookingId, nextStatus) => {
    const { error } = await updateBookingStatusAdmin(bookingId, nextStatus);
    if (error) showToast(error.message, 'error');
    else {
      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, booking_status: nextStatus } : b))
      );
      setSelectedBooking((prev) =>
        prev && prev.id === bookingId ? { ...prev, booking_status: nextStatus } : prev
      );
      showToast(`Booking status updated to "${nextStatus}".`);
    }
  };

  const executePaymentStatusChange = async (bookingId, nextStatus) => {
    const { error } = await updatePaymentStatusAdmin(bookingId, nextStatus, profile?.email || 'admin');
    if (error) showToast(error.message, 'error');
    else {
      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, payment_status: nextStatus } : b))
      );
      setSelectedBooking((prev) =>
        prev && prev.id === bookingId ? { ...prev, payment_status: nextStatus } : prev
      );
      fetchSecurityAuditLogAdmin(60).then(setSecurityLogs);
      showToast(`Payment status verified as "${nextStatus}".`);
    }
  };

  const handlePaymentStatusChange = async (bookingId, nextStatus) => {
    const targetBooking = bookings.find((b) => b.id === bookingId);
    if (nextStatus === 'Paid' || nextStatus === 'Refunded') {
      setPendingSecureAction({
        title: `Authorize Payment Status → ${nextStatus}`,
        description:
          'Marking a customer booking as Paid or Refunded updates live financial revenue records and is logged in the security audit trail.',
        summary: `${targetBooking?.booking_reference || bookingId} • ${targetBooking?.customer_name || 'Customer'} • ${formatPriceINR(targetBooking?.total || 0)} → ${nextStatus}`,
        run: () => executePaymentStatusChange(bookingId, nextStatus),
      });
      return;
    }
    await executePaymentStatusChange(bookingId, nextStatus);
  };

  const handleAssignVendor = async (bookingId, vendorId) => {
    const existingAssign = latestAssignmentByBookingId.get(bookingId);
    const shareAmount =
      bookingVendorShares[bookingId] !== undefined && bookingVendorShares[bookingId] !== ''
        ? Number(bookingVendorShares[bookingId]) || 0
        : Number(existingAssign?.vendor_payout_amount) || 0;
    const { data, error } = await assignVendorToBookingAdmin(bookingId, vendorId, user?.id, shareAmount);
    if (error) showToast(error.message, 'error');
    else {
      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, assigned_vendor_id: vendorId || null } : b))
      );
      setSelectedBooking((prev) =>
        prev && prev.id === bookingId ? { ...prev, assigned_vendor_id: vendorId || null } : prev
      );
      if (data) {
        setVendorAssignments((prev) => [data, ...prev]);
      }
      showToast(
        vendorId
          ? shareAmount > 0
            ? `Work sent to vendor with payout share ${formatPriceINR(shareAmount)} — vendor notified!`
            : 'Work assigned — live notification sent to vendor!'
          : 'Vendor unassigned from booking.'
      );
    }
  };

  const handleUpdateVendorShare = async (booking) => {
    const existingAssign = latestAssignmentByBookingId.get(booking.id);
    const shareAmount = Math.max(0, Number(bookingVendorShares[booking.id]) || 0);
    if (!booking.assigned_vendor_id) {
      showToast('Select a vendor first before setting their payout share.', 'error');
      return;
    }
    if (existingAssign?.id) {
      const { data, error } = await updateAssignmentPayoutAdmin(existingAssign.id, shareAmount);
      if (error) showToast(error.message, 'error');
      else {
        if (data) {
          setVendorAssignments((prev) =>
            prev.map((a) => (a.id === existingAssign.id ? { ...a, ...data } : a))
          );
        }
        showToast(`Updated vendor payout share to ${formatPriceINR(shareAmount)}.`);
      }
    } else {
      await handleAssignVendor(booking.id, booking.assigned_vendor_id);
    }
  };

  const executeRecordVendorPayout = async (formSnapshot) => {
    const { data, error } = await recordVendorPayoutAdmin(formSnapshot, user?.id);
    if (error) showToast(error.message, 'error');
    else if (data) {
      setVendorPayouts((prev) => [data, ...prev]);
      setPayoutForm({
        vendor_id: formSnapshot.vendor_id,
        payout_type: 'Event Payout',
        booking_reference: '',
        amount: '',
        payment_mode: 'UPI',
        transaction_ref: '',
        status: 'Paid',
        notes: '',
      });
      fetchSecurityAuditLogAdmin(60).then(setSecurityLogs);
      showToast(`Recorded ${formSnapshot.payout_type} of ${formatPriceINR(data.amount)} to vendor.`);
    }
  };

  const handleRecordVendorPayout = async (e) => {
    e.preventDefault();
    if (!payoutForm.vendor_id || !Number(payoutForm.amount)) {
      showToast('Select a vendor and enter a valid INR amount.', 'error');
      return;
    }
    const selectedVendor = vendors.find((v) => v.id === payoutForm.vendor_id);
    const snapshot = { ...payoutForm };
    const verificationNote = selectedVendor?.payout_details_verified
      ? 'Verified Bank/UPI'
      : 'UNVERIFIED Bank/UPI — double-check before transfer';

    setPendingSecureAction({
      title: 'Authorize Vendor Payout / Salary',
      description:
        'Recording an Owner → Vendor payout updates the vendor’s live earnings ledger and creates a permanent security audit entry.',
      summary: `${selectedVendor?.business_name || 'Vendor'} • ${snapshot.payout_type}: ${formatPriceINR(snapshot.amount)} via ${snapshot.payment_mode} (${verificationNote})`,
      run: () => executeRecordVendorPayout(snapshot),
    });
  };

  const handleToggleVendorPayoutVerify = (vendor) => {
    const nextVerified = !vendor.payout_details_verified;
    const maskedAcc = vendor.bank_account_number
      ? maskBankAccount(vendor.bank_account_number)
      : 'No Bank A/C';
    const maskedUpi = vendor.upi_id ? maskUpiId(vendor.upi_id) : 'No UPI';

    setPendingSecureAction({
      title: nextVerified ? 'Verify Vendor Bank & UPI Account' : 'Revoke Vendor Bank/UPI Verification',
      description: nextVerified
        ? 'Confirm that you have independently verified this vendor’s bank account / IFSC / UPI ID (for example via phone or ₹1 test transfer) before marking it Verified.'
        : 'Revoking verification flags this vendor’s payout account as Pending Verification until re-checked.',
      summary: `${vendor.business_name} • A/C: ${maskedAcc} ${vendor.bank_ifsc ? `(${vendor.bank_ifsc})` : ''} • UPI: ${maskedUpi}`,
      run: async () => {
        const { data, error } = await verifyVendorPayoutDetailsAdmin(vendor.id, nextVerified);
        if (error) {
          showToast(error.message, 'error');
          return;
        }
        setVendors((prev) =>
          prev.map((row) =>
            row.id === vendor.id
              ? { ...row, ...(data || {}), payout_details_verified: nextVerified }
              : row
          )
        );
        fetchSecurityAuditLogAdmin(60).then(setSecurityLogs);
        showToast(
          nextVerified
            ? `Bank/UPI verified for "${vendor.business_name}".`
            : `Bank/UPI verification revoked for "${vendor.business_name}".`
        );
      },
    });
  };

  const handlePayoutStatusChange = (payout, nextStatus) => {
    const runUpdate = async () => {
      const { error } = await updateVendorPayoutStatusAdmin(payout.id, nextStatus);
      if (error) {
        showToast(error.message, 'error');
        return;
      }
      setVendorPayouts((prev) =>
        prev.map((row) => (row.id === payout.id ? { ...row, status: nextStatus } : row))
      );
      fetchSecurityAuditLogAdmin(60).then(setSecurityLogs);
      showToast(`Vendor payout marked ${nextStatus}.`);
    };

    if (nextStatus === 'Paid') {
      setPendingSecureAction({
        title: 'Authorize Marking Vendor Payout as Paid',
        description: 'Confirm your password before marking this vendor payout as Paid.',
        summary: `${payout.vendors?.business_name || 'Vendor'} • ${payout.payout_type} • ${formatPriceINR(payout.amount)} → Paid`,
        run: runUpdate,
      });
    } else {
      runUpdate();
    }
  };

  const toggleRevealVendorBank = (vendorId) => {
    setRevealedVendorIds((prev) => ({
      ...prev,
      [vendorId]: !prev[vendorId],
    }));
  };

  const handleEnquiryStatusChange = async (enquiryId, status) => {
    if (!isSupabaseConfigured || !supabase) return;
    const { error } = await supabase
      .from('custom_enquiries')
      .update({ status })
      .eq('id', enquiryId);
    if (error) showToast(error.message, 'error');
    else {
      setEnquiries((prev) => prev.map((e) => (e.id === enquiryId ? { ...e, status } : e)));
      showToast(`Enquiry marked as ${status}.`);
    }
  };

  const handleToggleReviewPublish = async (review) => {
    if (!isSupabaseConfigured || !supabase) return;
    const nextPub = !review.is_published;
    const { error } = await supabase
      .from('verified_reviews')
      .update({ is_published: nextPub })
      .eq('id', review.id);
    if (error) showToast(error.message, 'error');
    else {
      setReviews((prev) =>
        prev.map((r) => (r.id === review.id ? { ...r, is_published: nextPub } : r))
      );
      showToast(nextPub ? 'Customer review published to homepage!' : 'Review hidden from homepage.');
    }
  };

  const handleCreateVendor = async (e) => {
    e.preventDefault();
    const { data, error } = await createOrInviteVendorAdmin({
      ...vendorForm,
      service_cities: vendorForm.service_cities.split(',').map((s) => s.trim()).filter(Boolean),
      specialties: vendorForm.specialties.split(',').map((s) => s.trim()).filter(Boolean),
    });
    if (error) showToast(error.message, 'error');
    else if (data) {
      setVendors((prev) => [data, ...prev]);
      setVendorForm({
        business_name: '',
        contact_name: '',
        email: '',
        phone: '',
        service_cities: 'Berhampur, Bhubaneswar',
        specialties: 'Birthday, Romantic, Wedding',
      });
      showToast(`Vendor "${data.business_name}" added/invited.`);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    if (!isSupabaseConfigured || !supabase) {
      showToast('Connect Supabase to persist business settings.', 'error');
      return;
    }
    const snapshot = { ...settingsForm };
    setPendingSecureAction({
      title: 'Authorize Business & Owner Payment Settings',
      description:
        'Re-enter your Admin password before saving changes to business contact details or Owner payment/settlement configuration.',
      summary: `${snapshot.businessName} • Email: ${snapshot.email}${snapshot.ownerUpiId ? ` • UPI: ${snapshot.ownerUpiId}` : ''}`,
      run: async () => {
        const { error } = await supabase
          .from('site_settings')
          .upsert({ key: 'business_profile', value: snapshot }, { onConflict: 'key' });
        if (error) showToast(error.message, 'error');
        else showToast('Business identity & Owner payment settings saved to Supabase.');
      },
    });
  };

  const navGroups = [
    {
      label: 'Executive',
      items: [{ id: 'dashboard', label: 'Overview', icon: LayoutDashboard, badge: null }],
    },
    {
      label: 'Storefront CMS',
      items: [
        { id: 'banners', label: 'Banners & Slides', icon: ImageIcon, badge: 'CMS' },
        {
          id: 'queue',
          label: 'Subcategory Queue',
          icon: FolderTree,
          badge: unassignedProducts.length > 0 ? unassignedProducts.length : 'Done',
        },
        {
          id: 'products',
          label: 'Products',
          icon: Package,
          badge: products.length,
        },
        { id: 'categories', label: 'Categories', icon: FolderTree, badge: categories.length },
      ],
    },
    {
      label: 'Operations',
      items: [
        {
          id: 'bookings',
          label: 'Bookings',
          icon: CalendarCheck2,
          badge: stats.pendingBookings > 0 ? stats.pendingBookings : bookings.length,
        },
        {
          id: 'enquiries',
          label: 'Enquiries & Reviews',
          icon: MessageSquareHeart,
          badge: stats.newEnquiries + stats.pendingReviews || null,
        },
        { id: 'customers', label: 'Customers', icon: Users, badge: stats.customerCount || null },
        { id: 'vendors', label: 'Vendors', icon: Briefcase, badge: vendors.length || null },
      ],
    },
    {
      label: 'Finance & System',
      items: [
        { id: 'payments', label: 'Payments', icon: CreditCard, badge: null },
        { id: 'reports', label: 'Reports', icon: BarChart3, badge: null },
        {
          id: 'security',
          label: 'Security Log',
          icon: ShieldCheck,
          badge: securityLogs.length || null,
        },
        { id: 'settings', label: 'Settings', icon: Settings, badge: null },
      ],
    },
  ];

  const pipelineRows = [
    { label: 'Pending Confirmation', count: stats.pendingBookings, color: '#f59e0b' },
    { label: 'Confirmed Events', count: stats.confirmedBookings, color: '#16a34a' },
    { label: 'Completed Celebrations', count: stats.completedBookings, color: '#7c3aed' },
    { label: 'Cancelled', count: stats.cancelledBookings, color: '#ef4444' },
  ];

  return (
    <div className="exec-admin-root">
      <div className="container">
        <div className="exec-admin-grid">
          {/* Executive Velvet-Plum Sidebar */}
          <aside className={`exec-sidebar ${mobileNavOpen ? 'is-mobile-open' : ''}`} aria-label="Admin navigation">
            <div className="exec-sidebar__brand">
              <div className="exec-sidebar__emblem">E</div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <strong style={{ display: 'block', fontSize: '0.98rem', color: '#fff', lineHeight: 1.2 }}>
                  EZE Command
                </strong>
                <span style={{ fontSize: '0.72rem', color: '#fde68a', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {profile?.name || profile?.email || 'Studio Owner'}
                </span>
              </div>
              <button
                type="button"
                className="exec-sidebar__mobile-toggle"
                onClick={() => setMobileNavOpen((o) => !o)}
                aria-expanded={mobileNavOpen}
                aria-label={mobileNavOpen ? 'Close admin menu' : 'Open admin menu'}
              >
                {mobileNavOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>

            <div className="exec-sidebar__nav-body">
              {navGroups.map((group) => (
                <div key={group.label}>
                  <div className="exec-sidebar__group-label">{group.label}</div>
                  {group.items.map(({ id, label, icon: Icon, badge }) => (
                    <button
                      key={id}
                      type="button"
                      className={`exec-nav-item ${activeTab === id ? 'active' : ''}`}
                      onClick={() => {
                        setActiveTab(id);
                        setMobileNavOpen(false);
                        setActionMsg({ type: '', text: '' });
                      }}
                    >
                      <span className="exec-nav-item__left">
                        <Icon size={17} />
                        <span>{label}</span>
                      </span>
                      {badge !== null && badge !== 0 && (
                        <span className="exec-nav-pill">{badge}</span>
                      )}
                    </button>
                  ))}
                </div>
              ))}

              <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid rgba(255,255,255,0.1)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <Link to="/" className="btn btn-ghost-light btn-sm" style={{ width: '100%' }}>
                  <ExternalLink size={14} />
                  View Live Storefront
                </Link>
                <button
                  type="button"
                  className="btn btn-ghost-light btn-sm"
                  style={{ width: '100%' }}
                  onClick={loadAdminData}
                  disabled={refreshing}
                >
                  <RefreshCw size={14} />
                  {refreshing ? 'Syncing...' : 'Refresh Live Data'}
                </button>
              </div>
            </div>
          </aside>

          {/* Main Executive Workspace */}
          <main className="exec-main">
            {/* 15-min Inactivity Auto-Lock Warning Banner */}
            {idleWarning && (
              <div
                className="exec-surface"
                role="alert"
                style={{
                  padding: '14px 18px',
                  background: '#fffbeb',
                  borderColor: '#fcd34d',
                  color: '#92400e',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: '0.88rem' }}>
                  <Lock size={17} />
                  Admin security timeout: signing out automatically in {idleSecondsLeft}s due to inactivity.
                </span>
                <button type="button" className="btn btn-primary btn-sm" onClick={staySignedIn}>
                  Stay Signed In
                </button>
              </div>
            )}

            {/* Live Two-Way Admin Notification Center */}
            <PortalNotificationsPanel
              portalLabel="Admin"
              notifications={notifications}
              onMarkRead={async (id) => {
                await markNotificationRead(id);
                setNotifications((prev) =>
                  prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
                );
              }}
              onMarkAllRead={async () => {
                await markAllNotificationsRead({ role: 'admin' });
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
                if (n.booking_reference) {
                  setBookingSearch(n.booking_reference);
                }
              }}
            />

            {/* Global Action Toast */}
            {actionMsg.text && (
              <div
                className="exec-surface"
                style={{
                  padding: '14px 18px',
                  background: actionMsg.type === 'error' ? '#fef2f2' : '#f0fdf4',
                  borderColor: actionMsg.type === 'error' ? '#fecaca' : '#bbf7d0',
                  color: actionMsg.type === 'error' ? '#b91c1c' : '#166534',
                  fontWeight: 700,
                  fontSize: '0.88rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <CheckCircle2 size={17} />
                  {actionMsg.text}
                </span>
                <button
                  type="button"
                  onClick={() => setActionMsg({ type: '', text: '' })}
                  style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'inherit' }}
                >
                  <X size={16} />
                </button>
              </div>
            )}

            {/* 1. EXECUTIVE OVERVIEW DASHBOARD */}
            {activeTab === 'dashboard' && (
              <>
                <div className="exec-hero-card">
                  <div>
                    <span className="exec-hero-eyebrow">
                      <Sparkles size={13} />
                      {isSupabaseConfigured ? 'Supabase Live Connected' : 'Local Preview Mode'} • Berhampur HQ
                    </span>
                    <h1 className="exec-hero-title">
                      Welcome back, {profile?.name ? profile.name.split(' ')[0] : 'Owner'}
                    </h1>
                    <p className="exec-hero-sub">
                      Control homepage occasion slides, all 20 decoration categories, live INR pricing,
                      event bookings, vendors, and verified payments from one executive workspace.
                    </p>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, position: 'relative', zIndex: 2 }}>
                    <button
                      type="button"
                      className="btn-gold-glamour"
                      onClick={() => setActiveTab('banners')}
                    >
                      <ImageIcon size={15} />
                      Manage Slides
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost-light btn-sm"
                      onClick={() => setActiveTab('products')}
                    >
                      <Plus size={15} />
                      Add Product
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost-light btn-sm"
                      onClick={() => setActiveTab('bookings')}
                    >
                      View Bookings
                    </button>
                  </div>
                </div>

                {/* 4 Executive KPI Cards */}
                <div className="exec-kpi-grid">
                  <div
                    className="exec-kpi-card"
                    style={{ '--kpi-accent': 'linear-gradient(90deg, #E11D74, #FB7185)', '--kpi-bg': '#FCE7F3', '--kpi-color': '#BE125D' }}
                  >
                    <div className="exec-kpi-top">
                      <span className="exec-kpi-label">Total Bookings</span>
                      <div className="exec-kpi-icon"><CalendarCheck2 size={18} /></div>
                    </div>
                    <div className="exec-kpi-value">{stats.totalBookings}</div>
                    <div className="exec-kpi-foot">
                      {stats.pendingBookings} pending • {stats.confirmedBookings} confirmed
                    </div>
                  </div>

                  <div
                    className="exec-kpi-card"
                    style={{ '--kpi-accent': 'linear-gradient(90deg, #16A34A, #4ADE80)', '--kpi-bg': '#DCFCE7', '--kpi-color': '#15803D' }}
                  >
                    <div className="exec-kpi-top">
                      <span className="exec-kpi-label">Verified Revenue</span>
                      <div className="exec-kpi-icon"><IndianRupee size={18} /></div>
                    </div>
                    <div className="exec-kpi-value">
                      {stats.verifiedRevenue > 0 ? formatPriceINR(stats.verifiedRevenue) : '₹0'}
                    </div>
                    <div className="exec-kpi-foot">
                      Pending collection: {stats.pendingRevenue > 0 ? formatPriceINR(stats.pendingRevenue) : '₹0'}
                    </div>
                  </div>

                  <div
                    className="exec-kpi-card"
                    style={{ '--kpi-accent': 'linear-gradient(90deg, #7C3AED, #A855F7)', '--kpi-bg': '#F3E8FF', '--kpi-color': '#6D28D9' }}
                  >
                    <div className="exec-kpi-top">
                      <span className="exec-kpi-label">Catalogue</span>
                      <div className="exec-kpi-icon"><Package size={18} /></div>
                    </div>
                    <div className="exec-kpi-value">{products.length} Items</div>
                    <div className="exec-kpi-foot">
                      {categories.length} Categories • {unassignedProducts.length} unassigned
                    </div>
                  </div>

                  <div
                    className="exec-kpi-card"
                    style={{ '--kpi-accent': 'linear-gradient(90deg, #F97316, #FDBA74)', '--kpi-bg': '#FFF2E6', '--kpi-color': '#C2410C' }}
                  >
                    <div className="exec-kpi-top">
                      <span className="exec-kpi-label">People &amp; Leads</span>
                      <div className="exec-kpi-icon"><Users size={18} /></div>
                    </div>
                    <div className="exec-kpi-value">{stats.customerCount} Clients</div>
                    <div className="exec-kpi-foot">
                      {vendors.length} Vendors • {stats.newEnquiries} New Enquiries
                    </div>
                  </div>
                </div>

                {/* Pipeline & Top Categories Visual Row */}
                <div className="grid-2">
                  <div className="exec-surface">
                    <div className="exec-surface__head">
                      <h2 className="exec-surface__title">Booking Pipeline</h2>
                      <Clock size={18} color="#7C3AED" />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                      {pipelineRows.map((row) => {
                        const pct = stats.totalBookings > 0 ? Math.round((row.count / stats.totalBookings) * 100) : 0;
                        return (
                          <div key={row.label}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', fontWeight: 700 }}>
                              <span>{row.label}</span>
                              <span>{row.count} ({pct}%)</span>
                            </div>
                            <div className="exec-progress-track">
                              <div
                                className="exec-progress-fill"
                                style={{ width: `${pct}%`, background: row.color }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="exec-surface">
                    <div className="exec-surface__head">
                      <h2 className="exec-surface__title">Top Requested Categories</h2>
                      <BarChart3 size={18} color="#E11D74" />
                    </div>
                    {categoryBookingCounts.length === 0 ? (
                      <p style={{ color: 'var(--eze-muted)', fontSize: '0.9rem' }}>
                        Category ranking bars appear automatically as customer bookings come in.
                      </p>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        {categoryBookingCounts.slice(0, 5).map(([catName, qty]) => {
                          const maxQty = categoryBookingCounts[0][1] || 1;
                          const pct = Math.round((qty / maxQty) * 100);
                          return (
                            <div key={catName}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', fontWeight: 700 }}>
                                <span>{catName}</span>
                                <span>{qty} booked</span>
                              </div>
                              <div className="exec-progress-track">
                                <div className="exec-progress-fill" style={{ width: `${pct}%` }} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Recent Bookings */}
                <div className="exec-surface">
                  <div className="exec-surface__head">
                    <h2 className="exec-surface__title">Recent Bookings</h2>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setActiveTab('bookings')}>
                      Manage All Bookings
                    </button>
                  </div>
                  {bookings.length === 0 ? (
                    <p style={{ color: 'var(--eze-muted)' }}>No bookings submitted yet.</p>
                  ) : (
                    <div className="data-table-wrap">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Reference</th>
                            <th>Customer</th>
                            <th>Event Date</th>
                            <th>City</th>
                            <th>Total</th>
                            <th>Payment</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {bookings.slice(0, 6).map((b) => (
                            <tr key={b.id}>
                              <td><strong>{b.booking_reference}</strong></td>
                              <td>{b.customer_name}</td>
                              <td>{formatIndianDate(b.event_date)}</td>
                              <td>{b.city}</td>
                              <td><strong>{formatPriceINR(b.total)}</strong></td>
                              <td><span className={getStatusPillClass(b.payment_status)}>{b.payment_status}</span></td>
                              <td><span className={getStatusPillClass(b.booking_status)}>{b.booking_status}</span></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* 2. BANNERS & SLIDES CMS */}
            {activeTab === 'banners' && <BannerSlideManager />}

            {/* 2B. SAFE SUBCATEGORY ASSIGNMENT QUEUE */}
            {activeTab === 'queue' && <SafeSubcategoryQueue />}

            {/* 3. BOOKINGS MANAGEMENT + DETAIL DRAWER */}
            {activeTab === 'bookings' && (
              <div className="exec-surface">
                <div className="exec-surface__head">
                  <div>
                    <h1 className="exec-surface__title" style={{ fontSize: '1.5rem' }}>
                      Event Bookings ({filteredBookings.length})
                    </h1>
                    <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--eze-muted)' }}>
                      Filter by status, inspect full venue &amp; customisation details, assign decorator vendors, and update statuses.
                    </p>
                  </div>
                  <div className="header-search__box" style={{ padding: '7px 14px', maxWidth: 320 }}>
                    <Search size={15} color="#9333EA" />
                    <input
                      className="header-search__input"
                      placeholder="Search ref, customer, phone, city..."
                      value={bookingSearch}
                      onChange={(e) => setBookingSearch(e.target.value)}
                    />
                  </div>
                </div>

                <div className="chip-row" style={{ marginBottom: 18 }}>
                  {['All', ...BOOKING_STATUSES].map((st) => (
                    <button
                      key={st}
                      type="button"
                      className={`chip ${bookingStatusFilter === st ? 'active' : ''}`}
                      onClick={() => setBookingStatusFilter(st)}
                    >
                      {st}
                    </button>
                  ))}
                </div>

                <div className="data-table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Reference &amp; Customer</th>
                        <th>Event Schedule &amp; City</th>
                        <th>Decorations</th>
                        <th>Total &amp; Payment</th>
                        <th>Vendor</th>
                        <th>Status</th>
                        <th>Inspect</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredBookings.map((b) => (
                        <tr key={b.id}>
                          <td>
                            <strong style={{ color: 'var(--eze-pink-dark)' }}>{b.booking_reference}</strong>
                            <div style={{ fontWeight: 600 }}>{b.customer_name}</div>
                            <div style={{ fontSize: '0.76rem', color: 'var(--eze-muted)' }}>{b.customer_phone}</div>
                          </td>
                          <td>
                            <strong>{formatIndianDate(b.event_date)}</strong>
                            <div style={{ fontSize: '0.76rem', color: 'var(--eze-muted)' }}>{b.event_time}</div>
                            <div style={{ fontSize: '0.76rem' }}>{b.city} — {b.pincode}</div>
                          </td>
                          <td>
                            {(b.booking_items || []).map((it, idx) => (
                              <div key={idx} style={{ fontSize: '0.8rem', marginBottom: 3 }}>
                                <strong>{it.product_name}</strong> × {it.quantity}
                                <div style={{ fontSize: '0.72rem', color: 'var(--eze-purple)' }}>
                                  {it.category_name}{it.subcategory_name ? ` → ${it.subcategory_name}` : ''}
                                </div>
                              </div>
                            ))}
                          </td>
                          <td>
                            <strong>{formatPriceINR(b.total)}</strong>
                            <div style={{ marginTop: 4 }}>
                              <span className={getStatusPillClass(b.payment_status)}>
                                {b.payment_status} ({b.payment_method})
                              </span>
                            </div>
                          </td>
                          <td>
                            {(() => {
                              const latestAssign = latestAssignmentByBookingId.get(b.id);
                              const draftShare =
                                bookingVendorShares[b.id] !== undefined
                                  ? bookingVendorShares[b.id]
                                  : latestAssign?.vendor_payout_amount || '';
                              return (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                  <select
                                    className="form-select"
                                    style={{ minWidth: 160, padding: '7px 10px', fontSize: '0.82rem' }}
                                    value={b.assigned_vendor_id || ''}
                                    onChange={(e) => handleAssignVendor(b.id, e.target.value)}
                                  >
                                    <option value="">Unassigned</option>
                                    {vendors.map((v) => (
                                      <option key={v.id} value={v.id}>
                                        {v.business_name} ({v.status})
                                      </option>
                                    ))}
                                  </select>
                                  <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
                                    <input
                                      type="number"
                                      min="0"
                                      className="form-input"
                                      style={{ padding: '5px 8px', fontSize: '0.76rem', width: 105 }}
                                      placeholder="Share ₹"
                                      value={draftShare}
                                      onChange={(e) =>
                                        setBookingVendorShares((prev) => ({
                                          ...prev,
                                          [b.id]: e.target.value,
                                        }))
                                      }
                                    />
                                    {b.assigned_vendor_id && (
                                      <button
                                        type="button"
                                        className="btn btn-secondary btn-sm"
                                        style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                                        onClick={() => handleUpdateVendorShare(b)}
                                      >
                                        Save ₹
                                      </button>
                                    )}
                                  </div>
                                  {latestAssign && b.assigned_vendor_id && (
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                      <span
                                        className={getStatusPillClass(
                                          latestAssign.assignment_status === 'Accepted'
                                            ? 'Confirmed'
                                            : latestAssign.assignment_status === 'Declined'
                                              ? 'Cancelled'
                                              : latestAssign.assignment_status
                                        )}
                                        style={{ fontSize: '0.7rem' }}
                                      >
                                        Vendor: {latestAssign.assignment_status}
                                      </span>
                                    </div>
                                  )}
                                  {latestAssign?.vendor_notes && b.assigned_vendor_id && (
                                    <div style={{ fontSize: '0.72rem', color: 'var(--eze-muted)', maxWidth: 185 }}>
                                      Note: {latestAssign.vendor_notes}
                                    </div>
                                  )}
                                </div>
                              );
                            })()}
                          </td>
                          <td>
                            <select
                              className="form-select"
                              style={{ minWidth: 165, padding: '7px 10px', fontSize: '0.82rem' }}
                              value={b.booking_status}
                              onChange={(e) => handleBookingStatusChange(b.id, e.target.value)}
                            >
                              {BOOKING_STATUSES.map((st) => (
                                <option key={st} value={st}>{st}</option>
                              ))}
                            </select>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => setSelectedBooking(b)}
                            >
                              <Eye size={14} /> View
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Selected Booking Executive Detail Panel */}
                {selectedBooking && (
                  <div className="exec-detail-drawer">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                      <div>
                        <span className="section-eyebrow" style={{ marginBottom: 4 }}>Full Booking Dossier</span>
                        <h3 style={{ margin: 0, fontSize: '1.3rem' }}>
                          {selectedBooking.booking_reference} — {selectedBooking.customer_name}
                        </h3>
                      </div>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelectedBooking(null)}>
                        <X size={15} /> Close
                      </button>
                    </div>
                    <div className="grid-3" style={{ fontSize: '0.88rem' }}>
                      <div>
                        <strong>Customer Contact</strong>
                        <div>{selectedBooking.customer_phone}</div>
                        <div>{selectedBooking.customer_email}</div>
                      </div>
                      <div>
                        <strong>Event Venue &amp; Schedule</strong>
                        <div>{formatIndianDate(selectedBooking.event_date)} ({selectedBooking.event_time})</div>
                        <div>{selectedBooking.address}, {selectedBooking.city} — {selectedBooking.pincode}</div>
                      </div>
                      <div>
                        <strong>Customisation Notes</strong>
                        <div>{selectedBooking.customization_notes || 'No extra notes provided.'}</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap' }}>
                      <a
                        href={buildWhatsAppUrl('booking', {
                          bookingReference: selectedBooking.booking_reference,
                          city: selectedBooking.city,
                        })}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-whatsapp btn-sm"
                      >
                        <MessageCircle size={15} /> Open WhatsApp Coordination
                      </a>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 4. PRODUCTS */}
            {activeTab === 'products' && (
              <ProductManagement onOpenQueue={() => setActiveTab('queue')} />
            )}

            {/* 5. CATEGORIES */}
            {activeTab === 'categories' && <CategoryManagement />}

            {/* 6. ENQUIRIES & VERIFIED REVIEWS MODERATION */}
            {activeTab === 'enquiries' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
                <div className="exec-surface">
                  <div className="exec-surface__head">
                    <h1 className="exec-surface__title">Custom &amp; Availability Enquiries ({enquiries.length})</h1>
                  </div>
                  {enquiries.length === 0 ? (
                    <p style={{ color: 'var(--eze-muted)' }}>No custom or availability enquiries yet.</p>
                  ) : (
                    <div className="data-table-wrap">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Type &amp; Date</th>
                            <th>Customer</th>
                            <th>Occasion / Location</th>
                            <th>Message</th>
                            <th>Status</th>
                            <th>Reply</th>
                          </tr>
                        </thead>
                        <tbody>
                          {enquiries.map((enq) => (
                            <tr key={enq.id}>
                              <td>
                                <strong style={{ textTransform: 'capitalize' }}>
                                  {String(enq.enquiry_type || 'enquiry').replace('_', ' ')}
                                </strong>
                                <div style={{ fontSize: '0.75rem', color: 'var(--eze-muted)' }}>
                                  {formatIndianDate(enq.created_at)}
                                </div>
                              </td>
                              <td>
                                <strong>{enq.name}</strong>
                                <div style={{ fontSize: '0.76rem', color: 'var(--eze-muted)' }}>{enq.phone}</div>
                              </td>
                              <td>
                                {enq.occasion || 'General'}
                                <div style={{ fontSize: '0.76rem', color: 'var(--eze-muted)' }}>
                                  {enq.city} {enq.pincode}
                                </div>
                              </td>
                              <td style={{ maxWidth: 260 }}>{enq.message || '—'}</td>
                              <td>
                                <select
                                  className="form-select"
                                  style={{ padding: '6px 10px', fontSize: '0.82rem' }}
                                  value={enq.status || 'New'}
                                  onChange={(e) => handleEnquiryStatusChange(enq.id, e.target.value)}
                                >
                                  <option value="New">New</option>
                                  <option value="Contacted">Contacted</option>
                                  <option value="Quoted">Quoted</option>
                                  <option value="Closed">Closed</option>
                                </select>
                              </td>
                              <td>
                                <a
                                  href={buildWhatsAppUrl('custom', {
                                    occasion: enq.occasion,
                                    city: enq.city,
                                    pincode: enq.pincode,
                                  })}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="btn btn-whatsapp btn-sm"
                                >
                                  <MessageCircle size={13} /> WhatsApp
                                </a>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="exec-surface">
                  <div className="exec-surface__head">
                    <h2 className="exec-surface__title">Verified Customer Reviews Moderation ({reviews.length})</h2>
                  </div>
                  {reviews.length === 0 ? (
                    <p style={{ color: 'var(--eze-muted)' }}>
                      No customer reviews submitted yet. Verified reviews submitted from Customer Account appear here for approval.
                    </p>
                  ) : (
                    <div className="grid-2">
                      {reviews.map((rev) => (
                        <div
                          key={rev.id}
                          style={{
                            padding: 16,
                            borderRadius: 16,
                            background: 'var(--eze-cream)',
                            border: '1px solid var(--eze-border)',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <strong>{rev.customer_name}</strong>
                            <span style={{ display: 'inline-flex', gap: 2 }}>
                              {Array.from({ length: rev.rating }).map((_, idx) => (
                                <Star key={idx} size={14} fill="#F97316" color="#F97316" />
                              ))}
                            </span>
                          </div>
                          <div style={{ fontSize: '0.76rem', color: 'var(--eze-muted)', marginTop: 2 }}>
                            {rev.occasion} • {rev.city}
                          </div>
                          <p style={{ fontSize: '0.88rem', margin: '10px 0 14px' }}>&ldquo;{rev.comment}&rdquo;</p>
                          <button
                            type="button"
                            className={`btn btn-sm ${rev.is_published ? 'btn-secondary' : 'btn-primary'}`}
                            onClick={() => handleToggleReviewPublish(rev)}
                          >
                            {rev.is_published ? 'Published (Click to Hide)' : 'Approve & Publish to Homepage'}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 7. CUSTOMERS */}
            {activeTab === 'customers' && (
              <div className="exec-surface">
                <div className="exec-surface__head">
                  <h1 className="exec-surface__title">Registered Customers ({filteredCustomers.length})</h1>
                  <div className="header-search__box" style={{ padding: '7px 14px', maxWidth: 300 }}>
                    <Search size={15} color="#9333EA" />
                    <input
                      className="header-search__input"
                      placeholder="Search name, email, phone..."
                      value={customerSearch}
                      onChange={(e) => setCustomerSearch(e.target.value)}
                    />
                  </div>
                </div>
                <div className="data-table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Customer</th>
                        <th>Phone</th>
                        <th>City / PIN</th>
                        <th>Role</th>
                        <th>Bookings</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredCustomers.map((c) => {
                        const count = bookings.filter((b) => b.customer_id === c.id).length;
                        return (
                          <tr key={c.id}>
                            <td>
                              <strong>{c.name || 'Unnamed'}</strong>
                              <div style={{ fontSize: '0.76rem', color: 'var(--eze-muted)' }}>{c.email}</div>
                            </td>
                            <td>{c.phone || '—'}</td>
                            <td>{c.city} {c.pincode}</td>
                            <td><span className="status-pill status-pill--completed">{c.role}</span></td>
                            <td><strong>{count}</strong></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 8. VENDORS */}
            {activeTab === 'vendors' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
                <form className="exec-surface" onSubmit={handleCreateVendor}>
                  <div className="exec-surface__head">
                    <h2 className="exec-surface__title">Add / Invite Decorator Vendor Partner</h2>
                  </div>
                  <div className="form-grid">
                    <div className="form-field">
                      <label className="form-label">Vendor Business Name *</label>
                      <input
                        className="form-input"
                        required
                        value={vendorForm.business_name}
                        onChange={(e) => setVendorForm({ ...vendorForm, business_name: e.target.value })}
                      />
                    </div>
                    <div className="form-field">
                      <label className="form-label">Contact Person</label>
                      <input
                        className="form-input"
                        value={vendorForm.contact_name}
                        onChange={(e) => setVendorForm({ ...vendorForm, contact_name: e.target.value })}
                      />
                    </div>
                    <div className="form-field">
                      <label className="form-label">Email *</label>
                      <input
                        type="email"
                        className="form-input"
                        required
                        value={vendorForm.email}
                        onChange={(e) => setVendorForm({ ...vendorForm, email: e.target.value })}
                      />
                    </div>
                    <div className="form-field">
                      <label className="form-label">Phone (+91) *</label>
                      <input
                        className="form-input"
                        required
                        value={vendorForm.phone}
                        onChange={(e) => setVendorForm({ ...vendorForm, phone: e.target.value })}
                      />
                    </div>
                    <div className="form-field">
                      <label className="form-label">Service Cities (comma separated)</label>
                      <input
                        className="form-input"
                        value={vendorForm.service_cities}
                        onChange={(e) => setVendorForm({ ...vendorForm, service_cities: e.target.value })}
                      />
                    </div>
                    <div className="form-field">
                      <label className="form-label">Specialties (comma separated)</label>
                      <input
                        className="form-input"
                        value={vendorForm.specialties}
                        onChange={(e) => setVendorForm({ ...vendorForm, specialties: e.target.value })}
                      />
                    </div>
                    <div className="form-field">
                      <label className="form-label">Monthly Salary (₹ INR, optional)</label>
                      <input
                        type="number"
                        min="0"
                        className="form-input"
                        value={vendorForm.monthly_salary}
                        onChange={(e) => setVendorForm({ ...vendorForm, monthly_salary: e.target.value })}
                      />
                    </div>
                    <div className="form-field">
                      <label className="form-label">Default Commission % (per job)</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        className="form-input"
                        value={vendorForm.commission_rate}
                        onChange={(e) => setVendorForm({ ...vendorForm, commission_rate: e.target.value })}
                      />
                    </div>
                  </div>
                  <p style={{ margin: '10px 0 0', fontSize: '0.8rem', color: 'var(--eze-muted)' }}>
                    Private vendor login URL to share only with approved vendors:{' '}
                    <code>{window.location.origin}/vendor/login</code>
                  </p>
                  <button type="submit" className="btn btn-primary btn-sm" style={{ marginTop: 14 }}>
                    <Plus size={15} /> Create / Invite Vendor
                  </button>
                </form>

                {/* Owner -> Vendor Salary & Event Payout Recorder */}
                <form className="exec-surface" onSubmit={handleRecordVendorPayout}>
                  <div className="exec-surface__head">
                    <h2 className="exec-surface__title">Pay Vendor Salary / Event Payout (Owner → Vendor)</h2>
                  </div>
                  <div className="form-grid">
                    <div className="form-field">
                      <label className="form-label">Select Vendor *</label>
                      <select
                        className="form-select"
                        required
                        value={payoutForm.vendor_id}
                        onChange={(e) => setPayoutForm({ ...payoutForm, vendor_id: e.target.value })}
                      >
                        <option value="">-- Choose Vendor --</option>
                        {vendors.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.business_name} ({v.phone})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-field">
                      <label className="form-label">Payout Type *</label>
                      <select
                        className="form-select"
                        value={payoutForm.payout_type}
                        onChange={(e) => setPayoutForm({ ...payoutForm, payout_type: e.target.value })}
                      >
                        <option value="Event Payout">Event Payout</option>
                        <option value="Monthly Salary">Monthly Salary</option>
                        <option value="Advance">Advance</option>
                        <option value="Bonus">Bonus</option>
                        <option value="Reimbursement">Reimbursement</option>
                      </select>
                    </div>
                    <div className="form-field">
                      <label className="form-label">Amount (₹ INR) *</label>
                      <input
                        type="number"
                        min="1"
                        required
                        className="form-input"
                        value={payoutForm.amount}
                        onChange={(e) => setPayoutForm({ ...payoutForm, amount: e.target.value })}
                        placeholder="e.g., 5000"
                      />
                    </div>
                    <div className="form-field">
                      <label className="form-label">Payment Mode</label>
                      <select
                        className="form-select"
                        value={payoutForm.payment_mode}
                        onChange={(e) => setPayoutForm({ ...payoutForm, payment_mode: e.target.value })}
                      >
                        <option value="UPI">UPI</option>
                        <option value="Bank Transfer">Bank Transfer</option>
                        <option value="Cash">Cash</option>
                        <option value="Cheque">Cheque</option>
                      </select>
                    </div>
                    <div className="form-field">
                      <label className="form-label">Linked Booking Ref (Optional)</label>
                      <input
                        className="form-input"
                        value={payoutForm.booking_reference}
                        onChange={(e) => setPayoutForm({ ...payoutForm, booking_reference: e.target.value })}
                        placeholder="e.g., EZE-20261205-XXXX"
                      />
                    </div>
                    <div className="form-field">
                      <label className="form-label">UTR / Transaction Reference</label>
                      <input
                        className="form-input"
                        value={payoutForm.transaction_ref}
                        onChange={(e) => setPayoutForm({ ...payoutForm, transaction_ref: e.target.value })}
                        placeholder="UPI / Bank Ref No."
                      />
                    </div>
                    <div className="form-field">
                      <label className="form-label">Payout Status</label>
                      <select
                        className="form-select"
                        value={payoutForm.status}
                        onChange={(e) => setPayoutForm({ ...payoutForm, status: e.target.value })}
                      >
                        <option value="Paid">Paid</option>
                        <option value="Pending">Pending</option>
                      </select>
                    </div>
                    <div className="form-field">
                      <label className="form-label">Notes</label>
                      <input
                        className="form-input"
                        value={payoutForm.notes}
                        onChange={(e) => setPayoutForm({ ...payoutForm, notes: e.target.value })}
                        placeholder="e.g., December salary / Haldi setup share"
                      />
                    </div>
                  </div>
                  {(() => {
                    const picked = vendors.find((v) => v.id === payoutForm.vendor_id);
                    if (!picked) return null;
                    const hasAnyPayoutInfo = Boolean(picked.bank_account_number || picked.upi_id);
                    return (
                      <div
                        style={{
                          marginTop: 12,
                          padding: '10px 14px',
                          borderRadius: 12,
                          background: picked.payout_details_verified ? '#f0fdf4' : '#fffbeb',
                          border: `1px solid ${picked.payout_details_verified ? '#bbf7d0' : '#fcd34d'}`,
                          color: picked.payout_details_verified ? '#166534' : '#92400e',
                          fontSize: '0.82rem',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          flexWrap: 'wrap',
                        }}
                      >
                        {picked.payout_details_verified ? (
                          <ShieldCheck size={16} />
                        ) : (
                          <AlertTriangle size={16} />
                        )}
                        <span>
                          <strong>{picked.business_name}:</strong>{' '}
                          {picked.payout_details_verified
                            ? 'Owner-Verified Payout Account'
                            : hasAnyPayoutInfo
                              ? 'Bank/UPI NOT yet verified by Owner — double-check account details before transferring!'
                              : 'Vendor has not added Bank Account or UPI ID yet.'}
                          {hasAnyPayoutInfo && (
                            <>
                              {' • '}
                              {picked.upi_id ? `UPI: ${maskUpiId(picked.upi_id)}` : ''}
                              {picked.upi_id && picked.bank_account_number ? ' | ' : ''}
                              {picked.bank_account_number
                                ? `A/C: ${maskBankAccount(picked.bank_account_number)} (${picked.bank_ifsc || 'No IFSC'})`
                                : ''}
                            </>
                          )}
                        </span>
                      </div>
                    );
                  })()}
                  <button type="submit" className="btn btn-primary btn-sm" style={{ marginTop: 14 }}>
                    <Lock size={14} /> Verify Password &amp; Record Payout
                  </button>
                </form>

                <div className="exec-surface">
                  <div className="exec-surface__head">
                    <div>
                      <h2 className="exec-surface__title">Vendor Roster &amp; Compensation ({vendors.length})</h2>
                      <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: 'var(--eze-muted)' }}>
                        Bank account numbers &amp; UPI IDs are masked by default for security. Verify each vendor&apos;s payout account before releasing payouts.
                      </p>
                    </div>
                  </div>
                  <div className="data-table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Business &amp; Contact</th>
                          <th>Salary / Commission</th>
                          <th>Masked Bank &amp; UPI Verification</th>
                          <th>Paid Total</th>
                          <th>Account Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {vendors.map((v) => {
                          const assignedCount = bookings.filter((b) => b.assigned_vendor_id === v.id).length;
                          const paidTotal = vendorPayouts
                            .filter((p) => p.vendor_id === v.id && p.status === 'Paid')
                            .reduce((s, p) => s + (Number(p.amount) || 0), 0);
                          const isRevealed = Boolean(revealedVendorIds[v.id]);
                          const hasBankOrUpi = Boolean(v.bank_account_number || v.upi_id || v.bank_details);
                          return (
                            <tr key={v.id}>
                              <td>
                                <strong>{v.business_name}</strong> ({assignedCount} jobs)
                                <div style={{ fontSize: '0.78rem', color: 'var(--eze-muted)' }}>
                                  {v.contact_name} • {v.email} • {v.phone}
                                </div>
                              </td>
                              <td style={{ fontSize: '0.82rem' }}>
                                <div>Salary: <strong>{Number(v.monthly_salary) > 0 ? formatPriceINR(v.monthly_salary) : '₹0'}</strong></div>
                                <div>Share: <strong>{Number(v.commission_rate) || 0}%</strong></div>
                              </td>
                              <td style={{ fontSize: '0.78rem', minWidth: 250 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
                                  <span
                                    className={`status-pill ${
                                      v.payout_details_verified
                                        ? 'status-pill--confirmed'
                                        : 'status-pill--pending'
                                    }`}
                                    style={{ fontSize: '0.7rem' }}
                                  >
                                    {v.payout_details_verified ? 'Verified by Owner' : 'Pending Verification'}
                                  </span>
                                  {hasBankOrUpi && (
                                    <button
                                      type="button"
                                      onClick={() => toggleRevealVendorBank(v.id)}
                                      style={{
                                        border: '1px solid var(--eze-border)',
                                        background: '#fff',
                                        borderRadius: 999,
                                        padding: '2px 8px',
                                        fontSize: '0.7rem',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: 4,
                                      }}
                                    >
                                      {isRevealed ? <EyeOff size={12} /> : <Eye size={12} />}
                                      {isRevealed ? 'Hide' : 'Reveal'}
                                    </button>
                                  )}
                                </div>
                                {v.upi_id ? (
                                  <div style={{ fontFamily: 'monospace', color: 'var(--eze-ink)' }}>
                                    UPI: {isRevealed ? v.upi_id : maskUpiId(v.upi_id)}
                                  </div>
                                ) : (
                                  <div style={{ color: 'var(--eze-muted)' }}>UPI: Not set</div>
                                )}
                                {v.bank_account_number ? (
                                  <div style={{ color: 'var(--eze-muted)', marginTop: 2 }}>
                                    {v.bank_account_holder ? `${v.bank_account_holder} • ` : ''}
                                    {v.bank_name || 'Bank'} •{' '}
                                    <span style={{ fontFamily: 'monospace', color: 'var(--eze-ink)' }}>
                                      {isRevealed
                                        ? v.bank_account_number
                                        : maskBankAccount(v.bank_account_number)}
                                    </span>
                                    {v.bank_ifsc ? ` • IFSC: ${v.bank_ifsc}` : ''}
                                  </div>
                                ) : v.bank_details ? (
                                  <div style={{ color: 'var(--eze-muted)', marginTop: 2 }}>{v.bank_details}</div>
                                ) : null}
                                {hasBankOrUpi && (
                                  <button
                                    type="button"
                                    className={`btn btn-sm ${v.payout_details_verified ? 'btn-secondary' : 'btn-primary'}`}
                                    style={{ marginTop: 6, padding: '4px 10px', fontSize: '0.72rem' }}
                                    onClick={() => handleToggleVendorPayoutVerify(v)}
                                  >
                                    <ShieldCheck size={12} />
                                    {v.payout_details_verified ? 'Revoke Verification' : 'Verify Bank/UPI'}
                                  </button>
                                )}
                              </td>
                              <td>
                                <strong style={{ color: '#15803D' }}>
                                  {paidTotal > 0 ? formatPriceINR(paidTotal) : '₹0'}
                                </strong>
                              </td>
                              <td>
                                <select
                                  className="form-select"
                                  style={{ padding: '6px 10px', fontSize: '0.82rem' }}
                                  value={v.status}
                                  onChange={async (e) => {
                                    const next = e.target.value;
                                    await updateVendorStatusAdmin(v.id, next);
                                    setVendors((prev) =>
                                      prev.map((row) => (row.id === v.id ? { ...row, status: next } : row))
                                    );
                                    showToast(`Vendor "${v.business_name}" status set to ${next}.`);
                                  }}
                                >
                                  <option value="invited">invited</option>
                                  <option value="active">active</option>
                                  <option value="inactive">inactive</option>
                                  <option value="suspended">suspended</option>
                                </select>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Recent Vendor Payouts Ledger */}
                {vendorPayouts.length > 0 && (
                  <div className="exec-surface">
                    <div className="exec-surface__head">
                      <h2 className="exec-surface__title">Owner → Vendor Payout Ledger ({vendorPayouts.length})</h2>
                    </div>
                    <div className="data-table-wrap">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Date</th>
                            <th>Vendor</th>
                            <th>Type &amp; Ref</th>
                            <th>Amount</th>
                            <th>Mode / UTR</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {vendorPayouts.map((p) => (
                            <tr key={p.id}>
                              <td>{formatIndianDate(p.paid_at)}</td>
                              <td><strong>{p.vendors?.business_name || 'Vendor'}</strong></td>
                              <td>
                                <strong>{p.payout_type}</strong>
                                {p.booking_reference && <div style={{ fontSize: '0.74rem', color: 'var(--eze-muted)' }}>{p.booking_reference}</div>}
                              </td>
                              <td><strong style={{ color: '#15803D' }}>{formatPriceINR(p.amount)}</strong></td>
                              <td style={{ fontSize: '0.8rem' }}>
                                {p.payment_mode}
                                {p.transaction_ref && <div style={{ fontSize: '0.72rem', fontFamily: 'monospace' }}>{p.transaction_ref}</div>}
                              </td>
                              <td>
                                <select
                                  className="form-select"
                                  style={{ padding: '5px 8px', fontSize: '0.8rem' }}
                                  value={p.status}
                                  onChange={(e) => handlePayoutStatusChange(p, e.target.value)}
                                >
                                  <option value="Paid">Paid</option>
                                  <option value="Pending">Pending</option>
                                </select>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 9. PAYMENTS RECONCILIATION */}
            {activeTab === 'payments' && (
              <div className="exec-surface">
                <div className="exec-surface__head">
                  <div>
                    <h1 className="exec-surface__title">Payments &amp; Reconciliation</h1>
                    <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--eze-muted)' }}>
                      Verified Paid: <strong>{stats.verifiedRevenue > 0 ? formatPriceINR(stats.verifiedRevenue) : '₹0'}</strong> • Pending:{' '}
                      <strong>{stats.pendingRevenue > 0 ? formatPriceINR(stats.pendingRevenue) : '₹0'}</strong>
                    </p>
                  </div>
                  <div className="chip-row">
                    {['All', ...PAYMENT_STATUSES].map((ps) => (
                      <button
                        key={ps}
                        type="button"
                        className={`chip ${paymentFilter === ps ? 'active' : ''}`}
                        onClick={() => setPaymentFilter(ps)}
                      >
                        {ps}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="data-table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Booking Reference</th>
                        <th>Customer</th>
                        <th>Method &amp; UTR / Ref</th>
                        <th>Amount</th>
                        <th>Verified Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredPayments.map((b) => {
                        const notesUtrMatch = String(b.customization_notes || '').match(/\[UPI UTR:\s*([^\]]+)\]/i);
                        const paymentRef = paymentRefByBookingId[b.id] || notesUtrMatch?.[1] || '';
                        return (
                        <tr key={b.id}>
                          <td><strong style={{ color: 'var(--eze-pink-dark)' }}>{b.booking_reference}</strong></td>
                          <td>{b.customer_name}</td>
                          <td>
                            <div style={{ textTransform: 'uppercase', fontWeight: 700 }}>{b.payment_method}</div>
                            {paymentRef && (
                              <div style={{ fontSize: '0.74rem', fontFamily: 'monospace', color: 'var(--eze-purple-deep)' }}>
                                UTR/Ref: {paymentRef}
                              </div>
                            )}
                          </td>
                          <td><strong>{formatPriceINR(b.total)}</strong></td>
                          <td>
                            <select
                              className="form-select"
                              style={{ padding: '6px 10px', fontSize: '0.82rem', maxWidth: 160 }}
                              value={b.payment_status}
                              onChange={(e) => handlePaymentStatusChange(b.id, e.target.value)}
                            >
                              {PAYMENT_STATUSES.map((ps) => (
                                <option key={ps} value={ps}>{ps}</option>
                              ))}
                            </select>
                          </td>
                        </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 10. REPORTS */}
            {activeTab === 'reports' && (
              <div className="grid-2">
                <div className="exec-surface">
                  <div className="exec-surface__head">
                    <h2 className="exec-surface__title">Executive Revenue &amp; Orders Report</h2>
                  </div>
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <li style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Total Bookings</span><strong>{stats.totalBookings}</strong>
                    </li>
                    <li style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Pending Confirmation</span><strong>{stats.pendingBookings}</strong>
                    </li>
                    <li style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Confirmed Events</span><strong>{stats.confirmedBookings}</strong>
                    </li>
                    <li style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span>Completed Celebrations</span><strong>{stats.completedBookings}</strong>
                    </li>
                    <li style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 10, borderTop: '1px solid var(--eze-border)' }}>
                      <span>Verified Paid Revenue</span>
                      <strong style={{ color: 'var(--eze-pink-dark)', fontSize: '1.1rem' }}>
                        {stats.verifiedRevenue > 0 ? formatPriceINR(stats.verifiedRevenue) : '₹0'}
                      </strong>
                    </li>
                  </ul>
                </div>

                <div className="exec-surface">
                  <div className="exec-surface__head">
                    <h2 className="exec-surface__title">Popular Categories Breakdown</h2>
                  </div>
                  {categoryBookingCounts.length === 0 ? (
                    <p style={{ color: 'var(--eze-muted)' }}>Category analytics populate as bookings are created.</p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      {categoryBookingCounts.map(([catName, qty]) => {
                        const maxQty = categoryBookingCounts[0][1] || 1;
                        return (
                          <div key={catName}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', fontWeight: 700 }}>
                              <span>{catName}</span>
                              <span>{qty} items</span>
                            </div>
                            <div className="exec-progress-track">
                              <div className="exec-progress-fill" style={{ width: `${Math.round((qty / maxQty) * 100)}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 10B. SECURITY & FINANCIAL AUDIT LOG */}
            {activeTab === 'security' && (
              <div className="exec-surface">
                <div className="exec-surface__head">
                  <div>
                    <h1 className="exec-surface__title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <ShieldCheck size={22} color="#16A34A" />
                      Financial &amp; Security Audit Log ({securityLogs.length})
                    </h1>
                    <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--eze-muted)' }}>
                      Admin-only immutable trail of vendor bank/UPI changes, owner verifications, customer payment updates, and salary/event payouts. Account numbers are automatically masked.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={async () => {
                      const logs = await fetchSecurityAuditLogAdmin(60);
                      setSecurityLogs(logs);
                      showToast('Security audit log refreshed.');
                    }}
                  >
                    <RefreshCw size={14} /> Refresh Log
                  </button>
                </div>

                {securityLogs.length === 0 ? (
                  <div
                    style={{
                      padding: 20,
                      borderRadius: 14,
                      background: 'var(--eze-cream)',
                      border: '1px solid var(--eze-border)',
                      color: 'var(--eze-muted)',
                      fontSize: '0.88rem',
                    }}
                  >
                    <strong>No security audit events recorded yet.</strong> Run{' '}
                    <code>supabase/security_hardening.sql</code> once in your Supabase SQL Editor to activate
                    automatic PostgreSQL audit logging &amp; anti-tampering protection for all payment, salary,
                    and bank/UPI actions.
                  </div>
                ) : (
                  <div className="data-table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Date &amp; Time</th>
                          <th>Event</th>
                          <th>Actor &amp; Role</th>
                          <th>Summary</th>
                          <th>Masked Details</th>
                        </tr>
                      </thead>
                      <tbody>
                        {securityLogs.map((log) => (
                          <tr key={log.id}>
                            <td style={{ whiteSpace: 'nowrap', fontSize: '0.8rem' }}>
                              {new Date(log.created_at).toLocaleString('en-IN')}
                            </td>
                            <td>
                              <span className="status-pill status-pill--completed" style={{ fontSize: '0.72rem' }}>
                                {log.event_type}
                              </span>
                            </td>
                            <td style={{ fontSize: '0.8rem' }}>
                              <strong>{log.actor_email || 'System'}</strong>
                              <div style={{ fontSize: '0.72rem', color: 'var(--eze-muted)', textTransform: 'uppercase' }}>
                                {log.actor_role || 'trigger'}
                              </div>
                            </td>
                            <td style={{ fontSize: '0.82rem' }}>{log.summary}</td>
                            <td style={{ fontSize: '0.74rem', fontFamily: 'monospace', maxWidth: 260, wordBreak: 'break-word' }}>
                              {log.metadata && Object.keys(log.metadata).length > 0
                                ? JSON.stringify(log.metadata)
                                : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* 11. SETTINGS */}
            {activeTab === 'settings' && (
              <form className="exec-surface" onSubmit={handleSaveSettings}>
                <div className="exec-surface__head">
                  <h1 className="exec-surface__title">Business Identity &amp; Service Settings</h1>
                </div>
                <div className="form-grid">
                  <div className="form-field">
                    <label className="form-label">Business Name</label>
                    <input
                      className="form-input"
                      value={settingsForm.businessName}
                      onChange={(e) => setSettingsForm({ ...settingsForm, businessName: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">HQ Base Location</label>
                    <input
                      className="form-input"
                      value={settingsForm.location}
                      onChange={(e) => setSettingsForm({ ...settingsForm, location: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Contact Phone</label>
                    <input
                      className="form-input"
                      value={settingsForm.phone}
                      onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">WhatsApp Number</label>
                    <input
                      className="form-input"
                      value={settingsForm.whatsapp}
                      onChange={(e) => setSettingsForm({ ...settingsForm, whatsapp: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Business Email</label>
                    <input
                      type="email"
                      className="form-input"
                      value={settingsForm.email}
                      onChange={(e) => setSettingsForm({ ...settingsForm, email: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Service Cities (comma separated)</label>
                    <input
                      className="form-input"
                      value={settingsForm.serviceCities}
                      onChange={(e) => setSettingsForm({ ...settingsForm, serviceCities: e.target.value })}
                    />
                  </div>
                  <div className="form-field form-field--full">
                    <label className="form-label">Service Area Availability Notice</label>
                    <textarea
                      rows={3}
                      className="form-textarea"
                      value={settingsForm.serviceArea}
                      onChange={(e) => setSettingsForm({ ...settingsForm, serviceArea: e.target.value })}
                    />
                  </div>
                </div>

                {/* Owner Receiving Payment & Razorpay Settlement Section */}
                <div
                  style={{
                    marginTop: 24,
                    paddingTop: 20,
                    borderTop: '1px solid var(--eze-border)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
                    <div>
                      <h2 className="exec-surface__title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <ShieldCheck size={19} color="#16A34A" />
                        Owner Receiving Account &amp; Online Payment Gateway
                      </h2>
                      <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--eze-muted)' }}>
                        Customer online payments settle directly into the Owner&apos;s bank account linked inside Razorpay. Never paste Razorpay Key Secret in browser settings.
                      </p>
                    </div>
                    {(() => {
                      const rzpKey = String(import.meta.env.VITE_RAZORPAY_KEY_ID || '').trim();
                      const isLive = rzpKey.startsWith('rzp_live_');
                      const isTest = rzpKey.startsWith('rzp_test_');
                      return (
                        <span
                          className={`status-pill ${
                            isLive
                              ? 'status-pill--confirmed'
                              : isTest
                                ? 'status-pill--completed'
                                : 'status-pill--pending'
                          }`}
                        >
                          {isLive
                            ? 'Razorpay LIVE Connected'
                            : isTest
                              ? 'Razorpay TEST Mode'
                              : 'Razorpay Keys Pending Setup'}
                        </span>
                      );
                    })()}
                  </div>

                  <div className="form-grid">
                    <div className="form-field">
                      <label className="form-label">Owner Business UPI ID (Auto-generates live QR on Checkout)</label>
                      <input
                        className="form-input"
                        value={settingsForm.ownerUpiId || ''}
                        onChange={(e) => setSettingsForm({ ...settingsForm, ownerUpiId: e.target.value })}
                        placeholder="e.g., ezeevents@oksbi or 9674582780@ybl"
                      />
                    </div>
                    <div className="form-field">
                      <label className="form-label">UPI Payee Display Name (shown in GPay / PhonePe)</label>
                      <input
                        className="form-input"
                        value={settingsForm.ownerUpiName || ''}
                        onChange={(e) => setSettingsForm({ ...settingsForm, ownerUpiName: e.target.value })}
                        placeholder="e.g., EZE EVENTS & DECOR"
                      />
                    </div>
                    <div className="form-field form-field--full">
                      <label className="form-label">
                        <QrCode size={14} style={{ display: 'inline', marginRight: 5 }} />
                        Upload Official PhonePe / GPay / Paytm / Bank QR Image (Optional)
                      </label>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                        <input
                          className="form-input"
                          style={{ flex: 1, minWidth: 220 }}
                          value={settingsForm.ownerQrUrl || ''}
                          onChange={(e) => setSettingsForm({ ...settingsForm, ownerQrUrl: e.target.value })}
                          placeholder="Upload QR image or paste URL (leave blank to auto-generate QR from UPI ID)"
                        />
                        <label className="btn btn-secondary btn-sm" style={{ cursor: uploadingQr ? 'wait' : 'pointer' }}>
                          <Upload size={15} />
                          {uploadingQr ? 'Uploading QR...' : 'Upload QR Image'}
                          <input
                            type="file"
                            accept="image/*"
                            hidden
                            disabled={uploadingQr}
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              e.target.value = '';
                              if (!file) return;
                              setUploadingQr(true);
                              const { url, error } = await uploadDecorImage(file, 'payment-qr');
                              if (error || !url) {
                                showToast(error?.message || 'QR upload failed.', 'error');
                              } else {
                                setSettingsForm((prev) => ({ ...prev, ownerQrUrl: url }));
                                showToast('UPI QR image uploaded! Click "Verify Password & Save Settings" below to publish it to Checkout.');
                              }
                              setUploadingQr(false);
                            }}
                          />
                        </label>
                        {settingsForm.ownerQrUrl && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            style={{ color: '#dc2626' }}
                            onClick={() => setSettingsForm((prev) => ({ ...prev, ownerQrUrl: '' }))}
                          >
                            Remove QR
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="form-field">
                      <label className="form-label">Razorpay Account Owner Email (Optional)</label>
                      <input
                        type="email"
                        className="form-input"
                        value={settingsForm.razorpayAccountEmail || ''}
                        onChange={(e) => setSettingsForm({ ...settingsForm, razorpayAccountEmail: e.target.value })}
                        placeholder="owner@gmail.com"
                      />
                    </div>
                    <div className="form-field">
                      <label className="form-label">Settlement Account Holder Name</label>
                      <input
                        className="form-input"
                        value={settingsForm.ownerAccountHolder || ''}
                        onChange={(e) => setSettingsForm({ ...settingsForm, ownerAccountHolder: e.target.value })}
                        placeholder="As registered with Bank / UPI"
                      />
                    </div>
                    <div className="form-field form-field--full">
                      <label className="form-label">Settlement Bank Name &amp; IFSC</label>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                        <input
                          className="form-input"
                          value={settingsForm.ownerBankName || ''}
                          onChange={(e) => setSettingsForm({ ...settingsForm, ownerBankName: e.target.value })}
                          placeholder="Bank Name"
                        />
                        <input
                          className="form-input"
                          style={{ textTransform: 'uppercase' }}
                          value={settingsForm.ownerBankIfsc || ''}
                          onChange={(e) => setSettingsForm({ ...settingsForm, ownerBankIfsc: e.target.value.toUpperCase() })}
                          placeholder="IFSC Code"
                        />
                      </div>
                    </div>
                  </div>

                  {(settingsForm.ownerUpiId || settingsForm.ownerQrUrl) && (
                    <div style={{ marginTop: 18 }}>
                      <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--eze-muted)', marginBottom: 8 }}>
                        Live Customer Checkout Preview (Test scanning with your phone!):
                      </div>
                      <UpiPaymentCard
                        ownerUpiId={settingsForm.ownerUpiId}
                        ownerUpiName={settingsForm.ownerUpiName || settingsForm.businessName}
                        ownerQrUrl={settingsForm.ownerQrUrl}
                        amount={15000}
                        bookingReference="PREVIEW"
                        compact
                      />
                    </div>
                  )}
                </div>

                <button type="submit" className="btn btn-primary" style={{ marginTop: 18 }}>
                  <Lock size={15} /> Verify Password &amp; Save Settings
                </button>
              </form>
            )}
          </main>
        </div>
      </div>

      {/* Password Re-Authentication Modal for Sensitive Financial Actions */}
      <SecurityReauthModal
        open={Boolean(pendingSecureAction)}
        title={pendingSecureAction?.title}
        description={pendingSecureAction?.description}
        actionSummary={pendingSecureAction?.summary}
        userEmail={user?.email || profile?.email || ''}
        onClose={() => setPendingSecureAction(null)}
        onConfirm={async () => {
          const action = pendingSecureAction;
          setPendingSecureAction(null);
          if (action?.run) {
            await action.run();
          }
        }}
      />
    </div>
  );
}
