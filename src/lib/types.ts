// Row shapes mirroring supabase/migrations/0001_init.sql + 0002_roles.sql +
// 0003_vet_codes.sql + 0006_manager.sql + 0007_vet_menu.sql +
// 0008_vet_client_file.sql

export type Role = 'client' | 'vet' | 'manager';

// A manager practices like a vet — same schedule, same roster, same policies —
// and additionally invites vets (see app/team.tsx). Both live in the (vet) app,
// so route guards ask this, not `role === 'vet'`. Null while the role loads.
export const isVetSide = (role: Role | null) => role === 'vet' || role === 'manager';

export type AcquisitionSource = 'organic' | 'vet_referral';

export type Profile = {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  role: Role;
  // 0003: a vet's claimed code (null for clients); the vet a client is bound to;
  // and how the client arrived, for analytics. All written only by claim_vet /
  // bind_vet (security definer) — never client-writable.
  vet_code: string | null;
  selected_vet_id: string | null;
  acquisition_source: AcquisitionSource;
  referred_by_vet_id: string | null;
  // 0008: the client's town, typed by the client in "Update my details". The
  // vet roster groups by it; null until they fill it in.
  city: string | null;
  created_at: string;
};

export type Pet = {
  id: string;
  owner_id: string;
  name: string;
  species: string;
  breed: string | null;
  sex: string | null;
  spayed: boolean | null;
  birthdate: string | null;
  weight_lbs: number | null;
  allergies: string[];
  medical_notes: string | null;
  photo_url: string | null; // cover = photo_urls[0]
  photo_urls: string[];
  is_primary: boolean;
  created_at: string;
};

export type VisitType = 'In-Clinic' | 'Home Visit' | 'Virtual';
export type ApptStatus = 'scheduled' | 'completed' | 'cancelled';

export type Appointment = {
  id: string;
  owner_id: string;
  pet_id: string | null;
  service_name: string;
  price: string | null;
  visit_type: VisitType;
  scheduled_at: string;
  vet_id: string | null;
  vet_name: string | null;
  status: ApptStatus;
  notes: string | null;
  created_at: string;
};

// 0007: a vet's own service menu and weekly hours, edited in-app and read by
// the client booking wizard. price is numeric in the DB (rendered as ₪ by
// formatILS); name/description are the vet's own words, displayed as-is.
export type VetService = {
  id: string;
  vet_id: string;
  visit_type: VisitType;
  name: string;
  description: string | null;
  price: number;
  icon: import('@/lib/services').ServiceIcon;
  position: number;
  created_at: string;
};

// Minutes since midnight; weekday follows Date.getDay() (0 = Sunday). A closed
// day has no row.
export type VetHoursRow = {
  vet_id: string;
  weekday: number;
  open_min: number;
  close_min: number;
  slot_min: number;
};

export type CareIcon = 'shieldcheck' | 'syringe' | 'pill' | 'star';

export type CareEvent = {
  id: string;
  owner_id: string;
  pet_id: string;
  type: 'vaccine' | 'treatment' | 'visit' | 'test';
  title: string;
  subtitle: string | null;
  icon: CareIcon;
  occurred_at: string;
  // 0008: paths inside the PRIVATE care-files bucket — not fetchable as-is.
  // Sign one with careFileUrl() at the moment it's opened.
  attachment_paths: string[];
  created_at: string;
};

export type Message = {
  id: string;
  owner_id: string;
  sender: 'owner' | 'care_team';
  body: string;
  created_at: string;
};

export type ReminderIcon = 'shield' | 'heart' | 'calendar';

export type Reminder = {
  id: string;
  owner_id: string;
  pet_id: string | null;
  type: string | null;
  title: string;
  subtitle: string | null;
  icon: ReminderIcon;
  due_at: string | null;
  status: 'upcoming' | 'completed';
  created_at: string;
};
