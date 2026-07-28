// Data-access gateway. Screens/hooks import from `@/lib/api`; only this layer
// (plus supabase.ts and auth.tsx) touches supabase-js. RLS is the authz boundary
// — never send owner_id; it defaults to auth.uid() in SQL.
export * from './profile';
export * from './pets';
export * from './care';
export * from './appointments';
export * from './messages';
export * from './reminders';
export * from './storage';
export * from './vet';
export * from './team';
export * from './vetMenu';
