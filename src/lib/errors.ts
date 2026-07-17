// Normalize an unknown thrown value to a display string. Lets call sites use
// `catch (e)` (unknown) under strict mode instead of `catch (e: any)`.
export function errorMessage(e: unknown): string {
  if (e instanceof Error) return e.message;
  if (typeof e === 'string') return e;
  // supabase-js rejects with plain objects (PostgrestError, AuthError), not
  // Errors — so the String() below renders them "[object Object]" and the real
  // reason never reaches the screen. Read .message off anything that has one.
  if (e !== null && typeof e === 'object') {
    const msg = (e as { message?: unknown }).message;
    if (typeof msg === 'string' && msg) return msg;
  }
  return String(e);
}
