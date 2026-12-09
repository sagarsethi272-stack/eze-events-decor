import React, { useEffect, useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import {
  User,
  CalendarCheck2,
  Heart,
  MapPin,
  CalendarHeart,
  LogOut,
  Trash2,
  Plus,
  Star,
  Info,
  ShoppingBag,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { fetchCustomerBookings, submitVerifiedReview } from '../services/bookingStore';
import { fetchReminders, addReminder, deleteReminder } from '../services/reminderStore';
import {
  BUSINESS_CONFIG,
  formatIndianDate,
  formatPriceINR,
} from '../config/businessConfig';

export default function AccountDashboard() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'bookings';
  const navigate = useNavigate();

  const {
    user,
    profile,
    savedAddresses,
    isAuthenticated,
    updateProfile,
    addSavedAddress,
    deleteSavedAddress,
    signOut,
  } = useAuth();
  const { wishlistItems, moveWishlistToCart, toggleWishlist } = useCart();

  const [bookings, setBookings] = useState([]);
  const [selectedBooking, setSelectedBooking] = useState(null);

  const [profileForm, setProfileForm] = useState({
    name: profile?.name || '',
    phone: profile?.phone || '',
    city: profile?.city || BUSINESS_CONFIG.defaultCity,
    pincode: profile?.pincode || '',
    address: profile?.address || '',
  });
  const [profileMsg, setProfileMsg] = useState('');

  const [addressForm, setAddressForm] = useState({
    label: 'Home',
    full_address: '',
    city: BUSINESS_CONFIG.defaultCity,
    pincode: '',
    landmark: '',
  });

  // Special Date Reminders (Section 14)
  const [reminders, setReminders] = useState([]);
  const [reminderStorage, setReminderStorage] = useState('local');
  const [remForm, setRemForm] = useState({
    occasionName: '',
    personName: '',
    reminderDate: '',
    notes: '',
  });
  const [remErr, setRemErr] = useState('');

  // Verified Review submission
  const [reviewForm, setReviewForm] = useState({
    occasion: 'Birthday Balloon Decoration',
    city: profile?.city || BUSINESS_CONFIG.defaultCity,
    rating: 5,
    comment: '',
  });
  const [reviewMsg, setReviewMsg] = useState('');

  useEffect(() => {
    setProfileForm({
      name: profile?.name || '',
      phone: profile?.phone || '',
      city: profile?.city || BUSINESS_CONFIG.defaultCity,
      pincode: profile?.pincode || '',
      address: profile?.address || '',
    });
  }, [profile]);

  useEffect(() => {
    if (user?.id) {
      fetchCustomerBookings(user.id).then(setBookings);
    }
    fetchReminders(user?.id).then(({ reminders: list, storageMode }) => {
      setReminders(list);
      setReminderStorage(storageMode);
    });
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileMsg('');
    const { error } = await updateProfile(profileForm);
    setProfileMsg(error ? error.message : 'Profile updated successfully.');
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    if (!addressForm.full_address.trim() || !addressForm.pincode.trim()) return;
    const { error } = await addSavedAddress(addressForm);
    if (!error) {
      setAddressForm({ label: 'Home', full_address: '', city: BUSINESS_CONFIG.defaultCity, pincode: '', landmark: '' });
    }
  };

  const handleAddReminder = async (e) => {
    e.preventDefault();
    setRemErr('');
    const { reminder, error, storageMode } = await addReminder(remForm, user?.id);
    if (error) {
      setRemErr(error);
    } else if (reminder) {
      setReminders((prev) =>
        [...prev, reminder].sort((a, b) => a.reminder_date.localeCompare(b.reminder_date))
      );
      if (storageMode) setReminderStorage(storageMode);
      setRemForm({ occasionName: '', personName: '', reminderDate: '', notes: '' });
    }
  };

  const handleDeleteReminder = async (id) => {
    await deleteReminder(id, user?.id);
    setReminders((prev) => prev.filter((r) => r.id !== id));
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setReviewMsg('');
    const res = await submitVerifiedReview(
      { ...reviewForm, customer_name: profile?.name || user?.email || 'EZE Customer' },
      user
    );
    if (!res.ok) setReviewMsg(res.error);
    else {
      setReviewMsg('Thank you! Your review has been submitted for admin verification.');
      setReviewForm((prev) => ({ ...prev, comment: '' }));
    }
  };

  const tabs = [
    { id: 'bookings', label: 'My Bookings', icon: CalendarCheck2 },
    { id: 'profile', label: 'My Profile', icon: User },
    { id: 'wishlist', label: `Wishlist (${wishlistItems.length})`, icon: Heart },
    { id: 'addresses', label: 'Saved Addresses', icon: MapPin },
    { id: 'reminders', label: `Date Reminders (${reminders.length})`, icon: CalendarHeart },
    { id: 'review', label: 'Write a Review', icon: Star },
  ];

  // Note: allow guest access specifically to the "reminders" tab (clearly marked browser-only),
  // while protecting account profile/bookings via ProtectedRoute or prompting login when unauthenticated.
  const isGuestOnReminders = !isAuthenticated && activeTab === 'reminders';

  return (
    <div className="container">
      <div className="admin-shell">
        <aside className="admin-sidebar">
          <div style={{ padding: '6px 10px 14px', borderBottom: '1px solid var(--eze-border)', marginBottom: 10 }}>
            <strong style={{ display: 'block', fontSize: '1.02rem' }}>
              {isAuthenticated ? profile?.name || 'EZE Customer' : 'Guest Visitor'}
            </strong>
            <span style={{ fontSize: '0.78rem', color: 'var(--eze-muted)' }}>
              {isAuthenticated ? profile?.email || user?.email : 'Sign in for cloud sync'}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {tabs.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                className={`admin-nav-btn ${activeTab === id ? 'active' : ''}`}
                onClick={() => setSearchParams({ tab: id })}
              >
                <Icon size={17} />
                <span>{label}</span>
              </button>
            ))}

            {isAuthenticated && (
              <button
                type="button"
                className="admin-nav-btn"
                style={{ color: '#dc2626', marginTop: 8 }}
                onClick={async () => {
                  await signOut();
                  navigate('/');
                }}
              >
                <LogOut size={17} />
                <span>Logout</span>
              </button>
            )}
          </div>
        </aside>

        <main style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          {!isAuthenticated && !isGuestOnReminders ? (
            <div className="card-panel" style={{ textAlign: 'center', padding: 40 }}>
              <h2>Sign In to Access Your Customer Dashboard</h2>
              <p style={{ color: 'var(--eze-muted)', maxWidth: 520, margin: '0 auto 20px' }}>
                View your bookings, payment details, saved addresses, and cloud-synced special date
                reminders securely with your EZE Events Supabase account.
              </p>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
                <Link to="/auth?mode=login" className="btn btn-primary">
                  Sign In
                </Link>
                <Link to="/auth?mode=signup" className="btn btn-secondary">
                  Create Account
                </Link>
              </div>
            </div>
          ) : (
            <>
              {/* MY BOOKINGS */}
              {activeTab === 'bookings' && (
                <div className="card-panel">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
                    <h1 style={{ margin: 0, fontSize: '1.5rem' }}>My Bookings</h1>
                    <Link to="/checkout" className="btn btn-primary btn-sm">
                      New Booking
                    </Link>
                  </div>

                  {bookings.length === 0 ? (
                    <p style={{ color: 'var(--eze-muted)' }}>
                      You have no bookings yet. Browse our 20 decoration categories to schedule your
                      next celebration!
                    </p>
                  ) : (
                    <div className="data-table-wrap">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Reference</th>
                            <th>Event Date &amp; Time</th>
                            <th>City</th>
                            <th>Total</th>
                            <th>Payment</th>
                            <th>Status</th>
                            <th>Details</th>
                          </tr>
                        </thead>
                        <tbody>
                          {bookings.map((b) => (
                            <tr key={b.id}>
                              <td><strong>{b.booking_reference}</strong></td>
                              <td>
                                {formatIndianDate(b.event_date)}
                                <div style={{ fontSize: '0.76rem', color: 'var(--eze-muted)' }}>{b.event_time}</div>
                              </td>
                              <td>{b.city} ({b.pincode})</td>
                              <td><strong>{formatPriceINR(b.total)}</strong></td>
                              <td>
                                <span
                                  className={`status-pill status-pill--${String(b.payment_status || 'pending').toLowerCase()}`}
                                >
                                  {b.payment_status} ({b.payment_method})
                                </span>
                              </td>
                              <td>
                                <span
                                  className={`status-pill status-pill--${
                                    b.booking_status === 'Confirmed'
                                      ? 'confirmed'
                                      : b.booking_status === 'Completed'
                                      ? 'completed'
                                      : b.booking_status === 'Cancelled'
                                      ? 'cancelled'
                                      : 'pending'
                                  }`}
                                >
                                  {b.booking_status}
                                </span>
                              </td>
                              <td>
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  onClick={() => setSelectedBooking(b)}
                                >
                                  View
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {selectedBooking && (
                    <div
                      style={{
                        marginTop: 20,
                        padding: 18,
                        borderRadius: 16,
                        background: 'var(--eze-cream)',
                        border: '1px solid var(--eze-border)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h3 style={{ margin: 0 }}>
                          Booking Details — {selectedBooking.booking_reference}
                        </h3>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => setSelectedBooking(null)}
                        >
                          Close
                        </button>
                      </div>
                      <p style={{ fontSize: '0.88rem', margin: '10px 0' }}>
                        <strong>Venue:</strong> {selectedBooking.address}, {selectedBooking.city} -{' '}
                        {selectedBooking.pincode}
                        <br />
                        <strong>Customisation Notes:</strong>{' '}
                        {selectedBooking.customization_notes || 'None'}
                      </p>
                      <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.88rem' }}>
                        {(selectedBooking.booking_items || []).map((item, idx) => (
                          <li key={idx}>
                            {item.product_name} ({item.category_name}
                            {item.subcategory_name ? ` → ${item.subcategory_name}` : ''}) ×{' '}
                            {item.quantity} — {formatPriceINR(item.price_snapshot)}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* MY PROFILE */}
              {activeTab === 'profile' && (
                <form className="card-panel" onSubmit={handleSaveProfile}>
                  <h1 style={{ margin: '0 0 18px', fontSize: '1.5rem' }}>My Profile</h1>
                  <div className="form-grid">
                    <div className="form-field">
                      <label className="form-label">Full Name</label>
                      <input
                        className="form-input"
                        value={profileForm.name}
                        onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                      />
                    </div>
                    <div className="form-field">
                      <label className="form-label">Mobile (+91)</label>
                      <input
                        className="form-input"
                        value={profileForm.phone}
                        onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                      />
                    </div>
                    <div className="form-field">
                      <label className="form-label">Default City</label>
                      <input
                        className="form-input"
                        value={profileForm.city}
                        onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                      />
                    </div>
                    <div className="form-field">
                      <label className="form-label">PIN Code</label>
                      <input
                        className="form-input"
                        maxLength={6}
                        value={profileForm.pincode}
                        onChange={(e) => setProfileForm({ ...profileForm, pincode: e.target.value.replace(/\D/g, '') })}
                      />
                    </div>
                    <div className="form-field form-field--full">
                      <label className="form-label">Default Event Address</label>
                      <textarea
                        rows={3}
                        className="form-textarea"
                        value={profileForm.address}
                        onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                      />
                    </div>
                  </div>
                  {profileMsg && (
                    <p style={{ color: '#15803d', fontWeight: 700, fontSize: '0.88rem', marginTop: 12 }}>
                      {profileMsg}
                    </p>
                  )}
                  <button type="submit" className="btn btn-primary" style={{ marginTop: 16 }}>
                    Save Profile
                  </button>
                </form>
              )}

              {/* WISHLIST */}
              {activeTab === 'wishlist' && (
                <div className="card-panel">
                  <h1 style={{ margin: '0 0 16px', fontSize: '1.5rem' }}>Saved Wishlist</h1>
                  {wishlistItems.length === 0 ? (
                    <p style={{ color: 'var(--eze-muted)' }}>No saved decorations yet.</p>
                  ) : (
                    <div className="grid-3">
                      {wishlistItems.map((item) => (
                        <div key={item.id} className="product-card">
                          <img src={item.image_url} alt={item.name} style={{ height: 180, width: '100%', objectFit: 'cover' }} />
                          <div className="product-card__body">
                            <h3 className="product-card__title">{item.name}</h3>
                            <div className="product-card__price">{formatPriceINR(item.price)}</div>
                            <div className="product-card__actions">
                              <button type="button" className="btn btn-primary btn-sm" onClick={() => moveWishlistToCart(item)}>
                                <ShoppingBag size={14} /> Cart
                              </button>
                              <button type="button" className="btn btn-secondary btn-sm" onClick={() => toggleWishlist(item)}>
                                Remove
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* SAVED ADDRESSES */}
              {activeTab === 'addresses' && (
                <div className="card-panel">
                  <h1 style={{ margin: '0 0 16px', fontSize: '1.5rem' }}>Saved Addresses</h1>
                  <form onSubmit={handleAddAddress} className="form-grid" style={{ marginBottom: 24 }}>
                    <div className="form-field">
                      <label className="form-label">Label</label>
                      <input
                        className="form-input"
                        value={addressForm.label}
                        onChange={(e) => setAddressForm({ ...addressForm, label: e.target.value })}
                        placeholder="Home / Parents House / Venue"
                      />
                    </div>
                    <div className="form-field">
                      <label className="form-label">City</label>
                      <input
                        className="form-input"
                        value={addressForm.city}
                        onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                      />
                    </div>
                    <div className="form-field">
                      <label className="form-label">PIN Code *</label>
                      <input
                        className="form-input"
                        required
                        maxLength={6}
                        value={addressForm.pincode}
                        onChange={(e) => setAddressForm({ ...addressForm, pincode: e.target.value.replace(/\D/g, '') })}
                      />
                    </div>
                    <div className="form-field">
                      <label className="form-label">Full Address *</label>
                      <input
                        className="form-input"
                        required
                        value={addressForm.full_address}
                        onChange={(e) => setAddressForm({ ...addressForm, full_address: e.target.value })}
                      />
                    </div>
                    <div className="form-field form-field--full">
                      <button type="submit" className="btn btn-primary btn-sm" style={{ width: 'fit-content' }}>
                        <Plus size={15} /> Save Address
                      </button>
                    </div>
                  </form>

                  <div className="grid-2">
                    {savedAddresses.map((addr) => (
                      <div key={addr.id} style={{ padding: 14, borderRadius: 14, background: 'var(--eze-cream)', border: '1px solid var(--eze-border)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <strong>{addr.label}</strong>
                          <button
                            type="button"
                            onClick={() => deleteSavedAddress(addr.id)}
                            style={{ border: 'none', background: 'transparent', color: '#dc2626', cursor: 'pointer' }}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                        <p style={{ margin: '6px 0 0', fontSize: '0.86rem', color: 'var(--eze-muted)' }}>
                          {addr.full_address}, {addr.city} — {addr.pincode}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* SPECIAL DATE REMINDERS (Section 14) */}
              {activeTab === 'reminders' && (
                <div className="card-panel">
                  <h1 style={{ margin: '0 0 8px', fontSize: '1.5rem' }}>Special Date Reminders</h1>
                  <div
                    style={{
                      padding: 12,
                      borderRadius: 12,
                      background: '#f5f3ff',
                      color: 'var(--eze-purple-deep)',
                      fontSize: '0.84rem',
                      display: 'flex',
                      gap: 8,
                      marginBottom: 18,
                    }}
                  >
                    <Info size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>
                      {reminderStorage === 'supabase'
                        ? 'Your reminders are saved securely to your Supabase account so you can view them anytime you sign in.'
                        : 'You are viewing reminders saved locally in this browser. Sign in to sync them securely to your Supabase account. Note: Browser-saved reminders are for personal viewing here and do not send automatic push or SMS notifications.'}
                    </span>
                  </div>

                  <form onSubmit={handleAddReminder} className="form-grid" style={{ marginBottom: 24 }}>
                    <div className="form-field">
                      <label className="form-label">Occasion Name *</label>
                      <input
                        className="form-input"
                        required
                        value={remForm.occasionName}
                        onChange={(e) => setRemForm({ ...remForm, occasionName: e.target.value })}
                        placeholder="e.g., Mom's 50th Birthday, Wedding Anniversary"
                      />
                    </div>
                    <div className="form-field">
                      <label className="form-label">Person&apos;s Name *</label>
                      <input
                        className="form-input"
                        required
                        value={remForm.personName}
                        onChange={(e) => setRemForm({ ...remForm, personName: e.target.value })}
                        placeholder="e.g., Priya Sharma"
                      />
                    </div>
                    <div className="form-field">
                      <label className="form-label">Special Date *</label>
                      <input
                        type="date"
                        className="form-input"
                        required
                        value={remForm.reminderDate}
                        onChange={(e) => setRemForm({ ...remForm, reminderDate: e.target.value })}
                      />
                    </div>
                    <div className="form-field">
                      <label className="form-label">Theme / Gift Notes (Optional)</label>
                      <input
                        className="form-input"
                        value={remForm.notes}
                        onChange={(e) => setRemForm({ ...remForm, notes: e.target.value })}
                        placeholder="Pastel arch + rose gold balloons"
                      />
                    </div>
                    {remErr && <p className="form-error form-field--full">{remErr}</p>}
                    <div className="form-field form-field--full">
                      <button type="submit" className="btn btn-primary btn-sm" style={{ width: 'fit-content' }}>
                        <Plus size={15} /> Save Special Date
                      </button>
                    </div>
                  </form>

                  {reminders.length === 0 ? (
                    <p style={{ color: 'var(--eze-muted)' }}>No special dates saved yet.</p>
                  ) : (
                    <div className="grid-2">
                      {reminders.map((r) => (
                        <div
                          key={r.id}
                          style={{
                            padding: 16,
                            borderRadius: 16,
                            background: 'var(--eze-cream)',
                            border: '1px solid var(--eze-border)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            gap: 12,
                          }}
                        >
                          <div>
                            <strong style={{ display: 'block', fontSize: '1rem' }}>
                              {r.occasion_name} — {r.person_name}
                            </strong>
                            <div style={{ fontSize: '0.84rem', color: 'var(--eze-pink-dark)', fontWeight: 700, marginTop: 4 }}>
                              {formatIndianDate(r.reminder_date)}
                            </div>
                            {r.notes && (
                              <div style={{ fontSize: '0.82rem', color: 'var(--eze-muted)', marginTop: 4 }}>
                                {r.notes}
                              </div>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteReminder(r.id)}
                            style={{ border: 'none', background: 'transparent', color: '#dc2626', cursor: 'pointer', alignSelf: 'flex-start' }}
                            aria-label="Delete reminder"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* WRITE A VERIFIED REVIEW */}
              {activeTab === 'review' && (
                <form className="card-panel" onSubmit={handleReviewSubmit}>
                  <h1 style={{ margin: '0 0 8px', fontSize: '1.5rem' }}>Submit Verified Customer Feedback</h1>
                  <p style={{ color: 'var(--eze-muted)', fontSize: '0.88rem', marginBottom: 18 }}>
                    Your authentic feedback is reviewed by our admin team before publishing on the
                    homepage.
                  </p>
                  <div className="form-grid">
                    <div className="form-field">
                      <label className="form-label">Occasion</label>
                      <input
                        className="form-input"
                        required
                        value={reviewForm.occasion}
                        onChange={(e) => setReviewForm({ ...reviewForm, occasion: e.target.value })}
                      />
                    </div>
                    <div className="form-field">
                      <label className="form-label">City</label>
                      <input
                        className="form-input"
                        required
                        value={reviewForm.city}
                        onChange={(e) => setReviewForm({ ...reviewForm, city: e.target.value })}
                      />
                    </div>
                    <div className="form-field">
                      <label className="form-label">Rating (1–5)</label>
                      <select
                        className="form-select"
                        value={reviewForm.rating}
                        onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}
                      >
                        {[5, 4, 3, 2, 1].map((r) => (
                          <option key={r} value={r}>
                            {r} Star{r > 1 ? 's' : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-field form-field--full">
                      <label className="form-label">Your Experience *</label>
                      <textarea
                        rows={4}
                        required
                        className="form-textarea"
                        value={reviewForm.comment}
                        onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                        placeholder="Share how our EZE Events team decorated your celebration..."
                      />
                    </div>
                  </div>
                  {reviewMsg && (
                    <p style={{ color: '#15803d', fontWeight: 700, fontSize: '0.88rem', marginTop: 12 }}>
                      {reviewMsg}
                    </p>
                  )}
                  <button type="submit" className="btn btn-primary" style={{ marginTop: 14 }}>
                    Submit Feedback
                  </button>
                </form>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
