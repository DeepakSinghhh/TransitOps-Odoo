-- ENUMS
create type user_role as enum ('fleet_manager', 'dispatcher', 'safety_officer', 'financial_analyst');
create type vehicle_status as enum ('Available', 'On Trip', 'In Shop', 'Retired');
create type driver_status as enum ('Available', 'On Trip', 'Off Duty', 'Suspended');
create type trip_status as enum ('Draft', 'Dispatched', 'Completed', 'Cancelled');

-- PROFILES (extends auth.users)
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  role user_role not null default 'dispatcher',
  full_name text
);

-- VEHICLES
create table vehicles (
  id uuid primary key default gen_random_uuid(),
  reg_no text unique not null,
  model text not null,
  type text not null,
  max_capacity numeric not null,
  odometer numeric default 0,
  acquisition_cost numeric default 0,
  status vehicle_status not null default 'Available',
  region text default 'Unassigned',
  created_at timestamptz default now()
);

-- DRIVERS
create table drivers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  license_no text unique not null,
  license_category text not null,
  license_expiry date not null,
  contact text,
  safety_score numeric default 100,
  status driver_status not null default 'Available',
  created_at timestamptz default now()
);

-- TRIPS
create table trips (
  id uuid primary key default gen_random_uuid(),
  code text unique not null default ('TR' || lpad(floor(random()*10000)::text, 4, '0')),
  source text not null,
  destination text not null,
  vehicle_id uuid references vehicles(id),
  driver_id uuid references drivers(id),
  cargo_weight numeric not null,
  planned_distance numeric,
  status trip_status not null default 'Draft',
  actual_odometer numeric,
  fuel_consumed numeric,
  created_at timestamptz default now()
);

-- MAINTENANCE LOGS
create table maintenance_logs (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid references vehicles(id) not null,
  service_type text not null,
  vendor text,
  cost numeric default 0,
  date date default current_date,
  status text default 'Active', -- Active | Completed
  created_at timestamptz default now()
);

-- FUEL LOGS
create table fuel_logs (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid references vehicles(id) not null,
  trip_id uuid references trips(id),
  liters numeric not null,
  cost numeric not null,
  date date default current_date
);

-- EXPENSES
create table expenses (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid references trips(id),
  vehicle_id uuid references vehicles(id),
  toll numeric default 0,
  misc numeric default 0,
  date date default current_date
);

-- ============ RULE-ENGINE FUNCTIONS ============

-- DISPATCH TRIP
create or replace function dispatch_trip(p_trip_id uuid)
returns void as $$
declare
  v_trip trips%rowtype;
  v_vehicle vehicles%rowtype;
  v_driver drivers%rowtype;
begin
  select * into v_trip from trips where id = p_trip_id;
  select * into v_vehicle from vehicles where id = v_trip.vehicle_id;
  select * into v_driver from drivers where id = v_trip.driver_id;

  if v_vehicle.status <> 'Available' then
    raise exception 'Vehicle % is not available (status: %)', v_vehicle.reg_no, v_vehicle.status;
  end if;

  if v_driver.status <> 'Available' then
    raise exception 'Driver % is not available (status: %)', v_driver.name, v_driver.status;
  end if;

  if v_driver.license_expiry < current_date then
    raise exception 'Driver % license has expired', v_driver.name;
  end if;

  if v_trip.cargo_weight > v_vehicle.max_capacity then
    raise exception 'Cargo weight % exceeds vehicle capacity %', v_trip.cargo_weight, v_vehicle.max_capacity;
  end if;

  update vehicles set status = 'On Trip' where id = v_vehicle.id;
  update drivers set status = 'On Trip' where id = v_driver.id;
  update trips set status = 'Dispatched' where id = p_trip_id;
end;
$$ language plpgsql security definer;

-- COMPLETE TRIP
create or replace function complete_trip(p_trip_id uuid, p_actual_odometer numeric, p_fuel_consumed numeric)
returns void as $$
declare
  v_trip trips%rowtype;
begin
  select * into v_trip from trips where id = p_trip_id;

  if v_trip.status <> 'Dispatched' then
    raise exception 'Only dispatched trips can be completed';
  end if;

  update trips set status = 'Completed', actual_odometer = p_actual_odometer, fuel_consumed = p_fuel_consumed
    where id = p_trip_id;

  update vehicles set status = 'Available', odometer = p_actual_odometer where id = v_trip.vehicle_id;
  update drivers set status = 'Available' where id = v_trip.driver_id;
end;
$$ language plpgsql security definer;

-- CANCEL TRIP
create or replace function cancel_trip(p_trip_id uuid)
returns void as $$
declare
  v_trip trips%rowtype;
begin
  select * into v_trip from trips where id = p_trip_id;

  if v_trip.status <> 'Dispatched' then
    raise exception 'Only dispatched trips can be cancelled';
  end if;

  update trips set status = 'Cancelled' where id = p_trip_id;
  update vehicles set status = 'Available' where id = v_trip.vehicle_id;
  update drivers set status = 'Available' where id = v_trip.driver_id;
end;
$$ language plpgsql security definer;

-- MAINTENANCE TRIGGERS
create or replace function handle_maintenance_insert()
returns trigger as $$
begin
  if new.status = 'Active' then
    update vehicles set status = 'In Shop' where id = new.vehicle_id;
  end if;
  return new;
end;
$$ language plpgsql;

create trigger trg_maintenance_insert
after insert on maintenance_logs
for each row execute function handle_maintenance_insert();

create or replace function handle_maintenance_close()
returns trigger as $$
begin
  if old.status = 'Active' and new.status = 'Completed' then
    update vehicles set status = 'Available'
      where id = new.vehicle_id and status <> 'Retired';
  end if;
  return new;
end;
$$ language plpgsql;

create trigger trg_maintenance_close
after update on maintenance_logs
for each row execute function handle_maintenance_close();

-- ============ RLS ============
alter table profiles enable row level security;
alter table vehicles enable row level security;
alter table drivers enable row level security;
alter table trips enable row level security;
alter table maintenance_logs enable row level security;
alter table fuel_logs enable row level security;
alter table expenses enable row level security;

-- Simple policy for hackathon speed: any authenticated user can read/write everything.
-- (Tighten per-role later if time allows.)
create policy "auth read profiles" on profiles for select using (auth.uid() is not null);
create policy "auth all vehicles" on vehicles for all using (auth.uid() is not null);
create policy "auth all drivers" on drivers for all using (auth.uid() is not null);
create policy "auth all trips" on trips for all using (auth.uid() is not null);
create policy "auth all maintenance" on maintenance_logs for all using (auth.uid() is not null);
create policy "auth all fuel" on fuel_logs for all using (auth.uid() is not null);
create policy "auth all expenses" on expenses for all using (auth.uid() is not null);

-- Auto-create profile on signup
create or replace function handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'role', 'dispatcher')
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function handle_new_user();
