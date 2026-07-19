// Row shapes mirroring supabase/migrations/0001_init.sql

export type Role = 'client' | 'vet';

export type Profile = {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  role: Role;
  specialty: string | null; // vet only
  clinic_name: string | null; // vet only
  vet_code: string | null; // vet only
  selected_vet_id: string | null; // client only — the vet they're bound to
  created_at: string;
};

export type SlotStatus = 'open' | 'booked' | 'blocked';

export type AvailabilitySlot = {
  id: string;
  vet_id: string;
  starts_at: string;
  duration_min: number;
  visit_type: VisitType;
  status: SlotStatus;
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
  photo_url: string | null;
  is_primary: boolean;
  created_at: string;
};

export type VisitType = 'In-Clinic' | 'Home Visit' | 'Virtual';
export type ApptStatus = 'scheduled' | 'completed' | 'cancelled' | 'no_show';

export type Appointment = {
  id: string;
  owner_id: string;
  vet_id: string | null;
  pet_id: string | null;
  slot_id: string | null;
  service_name: string;
  price: string | null;
  visit_type: VisitType;
  scheduled_at: string;
  vet_name: string | null;
  status: ApptStatus;
  notes: string | null;
  created_at: string;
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
  created_at: string;
};

export type Message = {
  id: string;
  owner_id: string; // the client in the thread
  vet_id: string | null; // the vet in the thread
  sender: 'client' | 'vet';
  body: string;
  read_by_owner: boolean;
  read_by_vet: boolean;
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
