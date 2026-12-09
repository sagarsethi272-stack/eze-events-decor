import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

/**
 * Loads live notifications scoped strictly by RLS:
 * - Admin receives only recipient_role = 'admin'
 * - Vendor receives only recipient_role = 'vendor' AND recipient_vendor_id = vendorId
 */
export async function fetchPortalNotifications({ role, vendorId = null, limit = 40 }) {
  if (!isSupabaseConfigured || !supabase) return [];

  let query = supabase
    .from('portal_notifications')
    .select('*')
    .eq('recipient_role', role)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (role === 'vendor' && vendorId) {
    query = query.eq('recipient_vendor_id', vendorId);
  }

  const { data, error } = await query;
  if (error || !Array.isArray(data)) return [];
  return data;
}

export async function markNotificationRead(notificationId) {
  if (!isSupabaseConfigured || !supabase || !notificationId) return { error: null };
  return supabase
    .from('portal_notifications')
    .update({ is_read: true })
    .eq('id', notificationId);
}

export async function markAllNotificationsRead({ role, vendorId = null }) {
  if (!isSupabaseConfigured || !supabase) return { error: null };

  let query = supabase
    .from('portal_notifications')
    .update({ is_read: true })
    .eq('recipient_role', role)
    .eq('is_read', false);

  if (role === 'vendor' && vendorId) {
    query = query.eq('recipient_vendor_id', vendorId);
  }

  return query;
}

/**
 * Subscribes to live Postgres INSERTs on portal_notifications via Supabase Realtime.
 * Returns an unsubscribe cleanup function.
 */
export function subscribePortalNotifications({ role, vendorId = null, onNewNotification }) {
  if (!isSupabaseConfigured || !supabase) return () => {};

  const channelName =
    role === 'vendor' && vendorId
      ? `eze-notif-vendor-${vendorId}`
      : 'eze-notif-admin';

  const filter =
    role === 'vendor' && vendorId
      ? `recipient_vendor_id=eq.${vendorId}`
      : 'recipient_role=eq.admin';

  const channel = supabase
    .channel(channelName)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'portal_notifications',
        filter,
      },
      (payload) => {
        if (payload?.new) {
          onNewNotification?.(payload.new);
        }
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
