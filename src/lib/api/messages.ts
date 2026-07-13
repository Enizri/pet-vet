import { supabase } from '@/lib/supabase';
import type { Message } from '@/lib/types';

export async function listMessages(): Promise<Message[]> {
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function sendMessage(
  body: string,
  sender: 'owner' | 'care_team' = 'owner',
): Promise<Message> {
  const { data, error } = await supabase
    .from('messages')
    .insert({ body, sender })
    .select()
    .single();
  if (error) throw error;
  return data;
}
