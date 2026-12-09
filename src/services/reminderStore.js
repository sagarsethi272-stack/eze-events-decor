import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

const GUEST_REMINDERS_KEY = 'eze_guest_reminders_v1';

function readGuestReminders() {
  try {
    const raw = localStorage.getItem(GUEST_REMINDERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeGuestReminders(list) {
  try {
    localStorage.setItem(GUEST_REMINDERS_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

export async function fetchReminders(userId) {
  if (isSupabaseConfigured && supabase && userId) {
    const { data, error } = await supabase
      .from('customer_reminders')
      .select('*')
      .eq('customer_id', userId)
      .order('reminder_date', { ascending: true });
    if (!error && data) return { reminders: data, storageMode: 'supabase' };
  }
  return { reminders: readGuestReminders(), storageMode: 'local' };
}

export async function addReminder({ occasionName, personName, reminderDate, notes = '' }, userId) {
  if (!occasionName?.trim() || !personName?.trim() || !reminderDate) {
    return { reminder: null, error: 'Occasion name, person name, and date are required.' };
  }

  if (isSupabaseConfigured && supabase && userId) {
    const { data, error } = await supabase
      .from('customer_reminders')
      .insert({
        customer_id: userId,
        occasion_name: occasionName.trim(),
        person_name: personName.trim(),
        reminder_date: reminderDate,
        notes: notes.trim(),
      })
      .select()
      .single();
    if (error) return { reminder: null, error: error.message };
    return { reminder: data, error: null, storageMode: 'supabase' };
  }

  const localItem = {
    id: `rem-${Date.now()}`,
    occasion_name: occasionName.trim(),
    person_name: personName.trim(),
    reminder_date: reminderDate,
    notes: notes.trim(),
    created_at: new Date().toISOString(),
  };
  const next = [...readGuestReminders(), localItem].sort((a, b) =>
    a.reminder_date.localeCompare(b.reminder_date)
  );
  writeGuestReminders(next);
  return { reminder: localItem, error: null, storageMode: 'local' };
}

export async function deleteReminder(reminderId, userId) {
  if (isSupabaseConfigured && supabase && userId) {
    const { error } = await supabase
      .from('customer_reminders')
      .delete()
      .eq('id', reminderId)
      .eq('customer_id', userId);
    return { error };
  }

  const next = readGuestReminders().filter((r) => r.id !== reminderId);
  writeGuestReminders(next);
  return { error: null };
}
