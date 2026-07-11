import { supabase } from '@/lib/supabase';
import type { Reminder } from '@/lib/types';

export async function listReminders(): Promise<Reminder[]> {
  const { data, error } = await supabase
    .from('reminders')
    .select('*')
    .order('due_at', { ascending: true });
  if (error) throw error;
  return data ?? [];
}
