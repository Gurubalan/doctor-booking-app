-- One row per booked 15-minute slot.
-- slot_date and slot_time are the clinic's local (India) date and time.
create table public.bookings (
  id            uuid primary key,
  slot_date     date not null check (extract(isodow from slot_date) between 1 and 6),
  slot_time     time not null check (
                  slot_time between '09:00' and '16:45'
                  and extract(minute from slot_time) in (0, 15, 30, 45)
                  and extract(second from slot_time) = 0),
  patient_name  text not null check (char_length(btrim(patient_name)) between 1 and 100),
  patient_phone text not null check (patient_phone ~ '^\+91[6-9][0-9]{9}$'),
  created_at    timestamptz not null default now(),

  -- The guarantee: two people can never hold the same slot.
  constraint bookings_one_per_slot unique (slot_date, slot_time)
);

-- Only the Next.js server (service_role) may touch this table.
-- Browsers must never be able to read patient names or phone numbers.
alter table public.bookings enable row level security;
revoke all on public.bookings from anon, authenticated;
grant select, insert, delete on public.bookings to service_role;

-- Shown after running this file: both public columns must be false.
select
  has_table_privilege('anon', 'public.bookings', 'select, insert, update, delete') as public_access,
  has_table_privilege('authenticated', 'public.bookings', 'select, insert, update, delete') as signed_in_access,
  has_table_privilege('service_role', 'public.bookings', 'insert') as server_access;
