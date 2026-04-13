-- Paste this into the Supabase SQL Editor to create the backend tables
-- used by the current Prisma schema in this app.

do $$ begin
  create type "Role" as enum ('ADMIN', 'BORROWER');
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type "EquipmentStatus" as enum ('AVAILABLE', 'OUT_OF_STOCK', 'MAINTENANCE');
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type "RequestStatus" as enum ('PENDING', 'APPROVED', 'REJECTED', 'RETURNED');
exception
  when duplicate_object then null;
end $$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new."updatedAt" = now();
  return new;
end;
$$;

create table if not exists public."User" (
  id text primary key,
  "fullName" text not null,
  email text not null unique,
  "passwordHash" text not null,
  role "Role" not null default 'BORROWER',
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);

create table if not exists public."Equipment" (
  id text primary key,
  name text not null,
  category text not null,
  description text,
  "imageUrl" text,
  quantity integer not null,
  "availableQuantity" integer not null,
  status "EquipmentStatus" not null default 'AVAILABLE',
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);

create table if not exists public."BorrowRequest" (
  id text primary key,
  "userId" text not null,
  "equipmentId" text not null,
  quantity integer not null,
  "borrowDate" timestamptz not null,
  "returnDate" timestamptz not null,
  status "RequestStatus" not null default 'PENDING',
  "overdueFlag" boolean not null default false,
  "rejectionReason" text,
  "approvedById" text,
  "approvedAt" timestamptz,
  "returnedAt" timestamptz,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now(),
  constraint "BorrowRequest_userId_fkey"
    foreign key ("userId") references public."User"(id) on delete cascade,
  constraint "BorrowRequest_equipmentId_fkey"
    foreign key ("equipmentId") references public."Equipment"(id) on delete cascade,
  constraint "BorrowRequest_approvedById_fkey"
    foreign key ("approvedById") references public."User"(id) on delete set null
);

create index if not exists "BorrowRequest_userId_idx" on public."BorrowRequest" ("userId");
create index if not exists "BorrowRequest_equipmentId_idx" on public."BorrowRequest" ("equipmentId");
create index if not exists "BorrowRequest_status_idx" on public."BorrowRequest" (status);

drop trigger if exists set_user_updated_at on public."User";
create trigger set_user_updated_at
before update on public."User"
for each row execute function public.set_updated_at();

drop trigger if exists set_equipment_updated_at on public."Equipment";
create trigger set_equipment_updated_at
before update on public."Equipment"
for each row execute function public.set_updated_at();

drop trigger if exists set_borrow_request_updated_at on public."BorrowRequest";
create trigger set_borrow_request_updated_at
before update on public."BorrowRequest"
for each row execute function public.set_updated_at();

-- Seed only the admin account. Borrowers will create accounts via /register.
insert into public."User" (
  id,
  "fullName",
  email,
  "passwordHash",
  role
)
values
  (
    'user-admin-001',
    'Gym Admin',
    'admin@gym.local',
    '$2b$10$Inih5ox4lsGHcHrNWrFHr.BIstS.WW4hqh08MmJSL2UjcrF8AcGZe',
    'ADMIN'
  )
on conflict (email) do nothing;

-- Seed complete gym equipment so admins can assign tools immediately.
insert into public."Equipment" (
  id,
  name,
  category,
  description,
  "imageUrl",
  quantity,
  "availableQuantity",
  status
)
values
  ('eq-treadmill-001', 'Treadmill', 'Cardio', 'Commercial treadmill for running and walking', null, 4, 4, 'AVAILABLE'),
  ('eq-bike-001', 'Stationary Bike', 'Cardio', 'Indoor cycling bike for cardio sessions', null, 5, 5, 'AVAILABLE'),
  ('eq-elliptical-001', 'Elliptical Trainer', 'Cardio', 'Low-impact cardio machine', null, 3, 3, 'AVAILABLE'),
  ('eq-rower-001', 'Rowing Machine', 'Cardio', 'Full-body cardio rower', null, 3, 3, 'AVAILABLE'),
  ('eq-spinbike-001', 'Spin Bike', 'Cardio', 'Heavy-duty indoor cycling bike', null, 4, 4, 'AVAILABLE'),
  ('eq-stairclimber-001', 'Stair Climber', 'Cardio', 'Step machine for cardio endurance', null, 2, 2, 'AVAILABLE'),
  ('eq-arctrainer-001', 'Arc Trainer', 'Cardio', 'Commercial low-impact cross trainer', null, 3, 3, 'AVAILABLE'),
  ('eq-jumprope-001', 'Speed Rope', 'Cardio', 'Jump rope for coordination and conditioning', null, 20, 20, 'AVAILABLE'),
  ('eq-dumbbells-001', 'Dumbbell Set', 'Free Weights', 'Adjustable dumbbells or weight rack', null, 10, 10, 'AVAILABLE'),
  ('eq-hexdumbbells-001', 'Hex Dumbbells', 'Free Weights', 'Rubber-coated dumbbells for general use', null, 15, 15, 'AVAILABLE'),
  ('eq-barbell-001', 'Barbell', 'Free Weights', 'Olympic barbell for strength training', null, 8, 8, 'AVAILABLE'),
  ('eq-plates-001', 'Weight Plates', 'Free Weights', 'Plates for barbell and machine loading', null, 30, 30, 'AVAILABLE'),
  ('eq-kettlebell-001', 'Kettlebells', 'Free Weights', 'Set of kettlebells for functional strength', null, 12, 12, 'AVAILABLE'),
  ('eq-ezcurlbar-001', 'EZ Curl Bar', 'Free Weights', 'Curved bar for curls and triceps work', null, 3, 3, 'AVAILABLE'),
  ('eq-benchpress-001', 'Bench Press Bench', 'Strength', 'Flat bench for pressing movements', null, 4, 4, 'AVAILABLE'),
  ('eq-adjustbench-001', 'Adjustable Bench', 'Strength', 'Incline/decline bench for versatile training', null, 6, 6, 'AVAILABLE'),
  ('eq-squatrack-001', 'Squat Rack', 'Strength', 'Rack for squats and barbell work', null, 4, 4, 'AVAILABLE'),
  ('eq-powerrack-001', 'Power Rack', 'Strength', 'Heavy-duty rack for squats and presses', null, 2, 2, 'AVAILABLE'),
  ('eq-cable-001', 'Cable Machine', 'Strength', 'Multi-purpose cable resistance machine', null, 3, 3, 'AVAILABLE'),
  ('eq-smith-001', 'Smith Machine', 'Strength', 'Guided barbell machine for compound lifts', null, 2, 2, 'AVAILABLE'),
  ('eq-legpress-001', 'Leg Press Machine', 'Strength', 'Plate-loaded leg press for lower body training', null, 2, 2, 'AVAILABLE'),
  ('eq-latpulldown-001', 'Lat Pulldown Machine', 'Strength', 'Upper back and lat pulldown station', null, 2, 2, 'AVAILABLE'),
  ('eq-chestpress-001', 'Chest Press Machine', 'Strength', 'Seated chest press station', null, 2, 2, 'AVAILABLE'),
  ('eq-pecdeck-001', 'Pec Deck Machine', 'Strength', 'Fly machine for chest isolation', null, 2, 2, 'AVAILABLE'),
  ('eq-legext-001', 'Leg Extension Machine', 'Strength', 'Isolation machine for quadriceps', null, 2, 2, 'AVAILABLE'),
  ('eq-legcurl-001', 'Leg Curl Machine', 'Strength', 'Machine for hamstring curls', null, 2, 2, 'AVAILABLE'),
  ('eq-seatedrow-001', 'Seated Row Machine', 'Strength', 'Row station for back training', null, 2, 2, 'AVAILABLE'),
  ('eq-assipdip-001', 'Assisted Dip Pull-Up Machine', 'Strength', 'Assisted upper body bodyweight station', null, 2, 2, 'AVAILABLE'),
  ('eq-medball-001', 'Medicine Balls', 'Functional', 'Weighted balls for core and conditioning', null, 10, 10, 'AVAILABLE'),
  ('eq-bands-001', 'Resistance Bands', 'Functional', 'Loop and tube bands for mobility and rehab', null, 25, 25, 'AVAILABLE'),
  ('eq-battleropes-001', 'Battle Ropes', 'Functional', 'Heavy ropes for conditioning and endurance', null, 3, 3, 'AVAILABLE'),
  ('eq-trx-001', 'TRX Suspension Trainer', 'Functional', 'Suspension straps for bodyweight training', null, 6, 6, 'AVAILABLE'),
  ('eq-plyobox-001', 'Plyo Boxes', 'Functional', 'Jump boxes for explosive training', null, 5, 5, 'AVAILABLE'),
  ('eq-yogamat-001', 'Yoga Mats', 'Studio', 'Exercise mats for floor work and stretching', null, 20, 20, 'AVAILABLE'),
  ('eq-foamroller-001', 'Foam Rollers', 'Recovery', 'Self-massage rollers for recovery', null, 12, 12, 'AVAILABLE'),
  ('eq-stretchband-001', 'Stretch Bands', 'Recovery', 'Light bands for warmups and mobility', null, 15, 15, 'AVAILABLE'),
  ('eq-medballrack-001', 'Medicine Ball Rack', 'Storage', 'Rack for storing medicine balls', null, 2, 2, 'AVAILABLE'),
  ('eq-dumbbellrack-001', 'Dumbbell Rack', 'Storage', 'Storage rack for dumbbells', null, 4, 4, 'AVAILABLE'),
  ('eq-weighttree-001', 'Weight Tree', 'Storage', 'Storage stand for weight plates', null, 3, 3, 'AVAILABLE'),
  ('eq-punchingbag-001', 'Punching Bag', 'Combat', 'Heavy bag for boxing and conditioning', null, 3, 3, 'AVAILABLE'),
  ('eq-speedbag-001', 'Speed Bag', 'Combat', 'Speed bag for hand-eye coordination training', null, 2, 2, 'AVAILABLE'),
  ('eq-heavybag-stand-001', 'Heavy Bag Stand', 'Combat', 'Freestanding punching bag stand', null, 2, 2, 'AVAILABLE'),
  ('eq-battleropesanchor-001', 'Battle Ropes Anchor', 'Functional', 'Anchor point for battle rope training', null, 3, 3, 'AVAILABLE'),
  ('eq-sled-001', 'Weighted Sled', 'Functional', 'Push/pull sled for conditioning', null, 2, 2, 'AVAILABLE'),
  ('eq-prowler-001', 'Prowler Sled', 'Functional', 'Athletic sled for speed and power training', null, 1, 1, 'AVAILABLE'),
  ('eq-wallballs-001', 'Wall Balls', 'Functional', 'Soft medicine balls for wall throws', null, 8, 8, 'AVAILABLE'),
  ('eq-barbellrack-001', 'Barbell Rack', 'Storage', 'Rack for storing barbells and plates', null, 3, 3, 'AVAILABLE'),
  ('eq-abmat-001', 'Ab Mat', 'Studio', 'Specialized mat for abdominal training', null, 6, 6, 'AVAILABLE'),
  ('eq-muscleup-rings-001', 'Gymnastics Rings', 'Functional', 'Suspension rings for upper body training', null, 4, 4, 'AVAILABLE'),
  ('eq-pulluprack-001', 'Pull-Up Bar Rig', 'Strength', 'Multi-grip pull-up bar system', null, 2, 2, 'AVAILABLE'),
  ('eq-landminepole-001', 'Landmine Pole', 'Strength', 'Rotating landmine attachment for barbell work', null, 3, 3, 'AVAILABLE')
on conflict (id) do nothing;
