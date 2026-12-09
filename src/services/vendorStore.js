import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

export async function fetchAllVendorsAdmin() {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('vendors')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) {
    console.error('[vendorStore] fetchAllVendorsAdmin:', error.message);
    return [];
  }
  return data || [];
}

export async function fetchAllVendorPayoutsAdmin() {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('vendor_payouts')
    .select('*, vendors(id, business_name, phone)')
    .order('paid_at', { ascending: false });
  if (error) {
    return [];
  }
  return data || [];
}

export async function fetchAllVendorAssignmentsAdmin() {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('vendor_assignments')
    .select('*')
    .order('assigned_at', { ascending: false });
  if (error) return [];
  return data || [];
}

export async function createOrInviteVendorAdmin(payload) {
  if (!isSupabaseConfigured || !supabase) {
    return { data: null, error: new Error('Supabase is not configured.') };
  }

  const cleanEmail = payload.email.trim().toLowerCase();

  // Check if a profile already exists for this email and promote role to 'vendor'
  let linkedProfileId = null;
  const { data: existingProf } = await supabase
    .from('profiles')
    .select('id, role')
    .eq('email', cleanEmail)
    .maybeSingle();

  if (existingProf?.id && existingProf.role !== 'admin') {
    linkedProfileId = existingProf.id;
    await supabase.from('profiles').update({ role: 'vendor' }).eq('id', existingProf.id);
  }

  // Try privileged invite-vendor Edge Function if no profile exists yet
  if (!linkedProfileId) {
    const { data: fnData, error: fnErr } = await supabase.functions.invoke('invite-vendor', {
      body: payload,
    });
    if (!fnErr && fnData?.vendor) {
      // Apply salary & commission fields if provided
      if (Number(payload.monthly_salary) > 0 || Number(payload.commission_rate) > 0) {
        await supabase
          .from('vendors')
          .update({
            monthly_salary: Number(payload.monthly_salary) || 0,
            commission_rate: Number(payload.commission_rate) || 0,
          })
          .eq('id', fnData.vendor.id);
      }
      return { data: fnData.vendor, error: null };
    }
  }

  // Insert vendor record directly (auto-links when vendor signs in via claim_vendor_profile)
  const { data, error } = await supabase
    .from('vendors')
    .insert({
      profile_id: linkedProfileId,
      business_name: payload.business_name.trim(),
      contact_name: (payload.contact_name || payload.business_name).trim(),
      email: cleanEmail,
      phone: payload.phone.trim(),
      service_cities: payload.service_cities?.length ? payload.service_cities : ['Berhampur'],
      specialties: payload.specialties || [],
      monthly_salary: Number(payload.monthly_salary) || 0,
      commission_rate: Number(payload.commission_rate) || 0,
      notes: payload.notes || '',
      status: linkedProfileId ? 'active' : 'invited',
    })
    .select()
    .single();

  return { data, error };
}

export async function updateVendorAdmin(vendorId, updates) {
  if (!isSupabaseConfigured || !supabase) {
    return { error: new Error('Supabase is not configured.') };
  }
  return supabase.from('vendors').update(updates).eq('id', vendorId).select().single();
}

export async function updateVendorStatusAdmin(vendorId, status) {
  return updateVendorAdmin(vendorId, { status });
}

export async function assignVendorToBookingAdmin(
  bookingId,
  vendorId,
  adminUserId,
  vendorPayoutAmount = 0
) {
  if (!isSupabaseConfigured || !supabase) {
    return { error: new Error('Supabase is not configured.') };
  }

  await supabase
    .from('vendor_assignments')
    .update({ assignment_status: 'Reassigned' })
    .eq('booking_id', bookingId)
    .in('assignment_status', ['Assigned', 'Accepted']);

  const { error: bErr } = await supabase
    .from('bookings')
    .update({ assigned_vendor_id: vendorId || null })
    .eq('id', bookingId);

  if (bErr) return { error: bErr };

  if (!vendorId) return { data: null, error: null };

  return supabase
    .from('vendor_assignments')
    .insert({
      booking_id: bookingId,
      vendor_id: vendorId,
      assigned_by: adminUserId || null,
      assignment_status: 'Assigned',
      vendor_payout_amount: Math.max(0, Number(vendorPayoutAmount) || 0),
    })
    .select()
    .single();
}

export async function updateAssignmentPayoutAdmin(assignmentId, vendorPayoutAmount) {
  if (!isSupabaseConfigured || !supabase) {
    return { error: new Error('Supabase is not configured.') };
  }
  return supabase
    .from('vendor_assignments')
    .update({ vendor_payout_amount: Math.max(0, Number(vendorPayoutAmount) || 0) })
    .eq('id', assignmentId)
    .select()
    .single();
}

export async function recordVendorPayoutAdmin(payload, adminUserId) {
  if (!isSupabaseConfigured || !supabase) {
    return { data: null, error: new Error('Supabase is not configured.') };
  }
  return supabase
    .from('vendor_payouts')
    .insert({
      vendor_id: payload.vendor_id,
      booking_id: payload.booking_id || null,
      booking_reference: (payload.booking_reference || '').trim(),
      payout_type: payload.payout_type || 'Event Payout',
      amount: Math.max(0, Number(payload.amount) || 0),
      payment_mode: payload.payment_mode || 'UPI',
      transaction_ref: (payload.transaction_ref || '').trim(),
      status: payload.status || 'Paid',
      notes: (payload.notes || '').trim(),
      paid_at: payload.paid_at || new Date().toISOString(),
      created_by: adminUserId || null,
    })
    .select('*, vendors(id, business_name, phone)')
    .single();
}

export async function updateVendorPayoutStatusAdmin(payoutId, status) {
  if (!isSupabaseConfigured || !supabase) {
    return { error: new Error('Supabase is not configured.') };
  }
  return supabase
    .from('vendor_payouts')
    .update({ status })
    .eq('id', payoutId)
    .select()
    .single();
}

/**
 * Loads ONLY the authenticated vendor's own profile, assigned bookings, assignment history,
 * and salary/payout ledger from Owner. Auto-links invited vendor email via claim_vendor_profile().
 */
export async function fetchVendorProfileAndAssignments(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) {
    return { vendor: null, assignments: [], bookings: [], payouts: [] };
  }

  // First try direct profile_id lookup
  let { data: vendor } = await supabase
    .from('vendors')
    .select('*')
    .eq('profile_id', userId)
    .maybeSingle();

  // If not yet linked, attempt safe email auto-claim RPC
  if (!vendor) {
    try {
      const { data: claimed } = await supabase.rpc('claim_vendor_profile');
      if (claimed) vendor = claimed;
    } catch {
      // RPC optional until vendor_portal_setup.sql is applied
    }
  }

  if (!vendor) {
    return { vendor: null, assignments: [], bookings: [], payouts: [] };
  }

  const [{ data: bookings }, { data: assignments }, { data: payouts }] = await Promise.all([
    supabase
      .from('bookings')
      .select('*, booking_items(*)')
      .eq('assigned_vendor_id', vendor.id)
      .order('event_date', { ascending: true }),
    supabase
      .from('vendor_assignments')
      .select('*, bookings(booking_reference, event_date, event_time, city, total, booking_status)')
      .eq('vendor_id', vendor.id)
      .order('assigned_at', { ascending: false }),
    supabase
      .from('vendor_payouts')
      .select('*')
      .eq('vendor_id', vendor.id)
      .order('paid_at', { ascending: false }),
  ]);

  const normalizeVendorBooking = (b) => {
    const ps = String(b.payment_status || 'Pending').toLowerCase();
    const bs = String(b.booking_status || 'Pending confirmation').toLowerCase();
    return {
      ...b,
      address: b.address || b.event_address || '',
      total: Number(b.total ?? b.total_amount ?? 0),
      payment_status:
        ps === 'paid' ? 'Paid' : ps === 'failed' ? 'Failed' : ps === 'refunded' ? 'Refunded' : 'Pending',
      booking_status:
        bs === 'confirmed'
          ? 'Confirmed'
          : bs === 'completed'
            ? 'Completed'
            : bs === 'cancelled'
              ? 'Cancelled'
              : 'Pending confirmation',
    };
  };

  return {
    vendor,
    bookings: (bookings || []).map(normalizeVendorBooking),
    assignments: assignments || [],
    payouts: payouts || [],
  };
}

export async function updateOwnVendorProfile(vendorId, updates) {
  if (!isSupabaseConfigured || !supabase || !vendorId) {
    return { data: null, error: new Error('Vendor session not available.') };
  }
  const cleanIfsc = String(updates.bank_ifsc || '').trim().toUpperCase();
  const cleanAcc = String(updates.bank_account_number || '').replace(/\s+/g, '');
  const cleanUpi = String(updates.upi_id || '').trim().toLowerCase();
  const cleanHolder = String(updates.bank_account_holder || '').trim();
  const cleanBank = String(updates.bank_name || '').trim();
  const bankSummary = cleanAcc
    ? `${cleanBank || 'Bank'} • ****${cleanAcc.slice(-4)} • ${cleanIfsc}`
    : updates.bank_details?.trim() || '';

  return supabase
    .from('vendors')
    .update({
      contact_name: updates.contact_name?.trim(),
      phone: updates.phone?.trim(),
      service_cities: updates.service_cities,
      specialties: updates.specialties,
      upi_id: cleanUpi,
      bank_account_holder: cleanHolder,
      bank_account_number: cleanAcc,
      bank_ifsc: cleanIfsc,
      bank_name: cleanBank,
      bank_details: bankSummary,
    })
    .eq('id', vendorId)
    .select()
    .single();
}

export async function verifyVendorPayoutDetailsAdmin(vendorId, verified) {
  if (!isSupabaseConfigured || !supabase) {
    return { data: null, error: new Error('Supabase is not configured.') };
  }
  return supabase
    .from('vendors')
    .update({ payout_details_verified: Boolean(verified) })
    .eq('id', vendorId)
    .select()
    .single();
}

export async function fetchSecurityAuditLogAdmin(limit = 50) {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('security_audit_log')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error || !Array.isArray(data)) return [];
  return data;
}

export async function updateVendorBookingProgress(
  bookingId,
  assignmentId,
  bookingStatus,
  assignmentStatus,
  vendorNotes = ''
) {
  if (!isSupabaseConfigured || !supabase) {
    return { error: new Error('Supabase is not configured.') };
  }

  let bookingErr = null;
  if (bookingStatus && ['Confirmed', 'Completed'].includes(bookingStatus)) {
    let res = await supabase
      .from('bookings')
      .update({ booking_status: bookingStatus })
      .eq('id', bookingId);
    if (res.error?.code === '23514') {
      res = await supabase
        .from('bookings')
        .update({ booking_status: bookingStatus.toLowerCase() })
        .eq('id', bookingId);
    }
    bookingErr = res.error || null;
  }

  let assignErr = null;
  if (assignmentId && assignmentStatus) {
    const res = await supabase
      .from('vendor_assignments')
      .update({ assignment_status: assignmentStatus, vendor_notes: vendorNotes })
      .eq('id', assignmentId);
    assignErr = res.error || null;
  }

  return { error: bookingErr || assignErr || null };
}
