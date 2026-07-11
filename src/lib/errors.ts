// Normalize an unknown thrown value to a display string. Lets call sites use
// `catch (e)` (unknown) under strict mode instead of `catch (e: any)`.
export function errorMessage(e: unknown): string {
  if (e instanceof Error) return e.message;
  if (typeof e === 'string') return e;
  return String(e);
}
