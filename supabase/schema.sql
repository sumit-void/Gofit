-- GoFit Supabase Schema
-- Run this in the Supabase SQL Editor after creating your project

-- Enable UUID generation
create extension if not exists "uuid-ossp";

-- Profiles table
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default 'Athlete',
  avatar_url text,
  age integer,
  height real,
  current_weight real,
  target_weight real,
  gender text check (gender in ('male', 'female', 'other')),
  activity_level text check (activity_level in ('sedentary', 'light', 'moderate', 'active', 'very_active')),
  calorie_target integer default 2200,
  protein_target integer default 150,
  carb_target integer default 250,
  fat_target integer default 70,
  water_target integer default 3000,
  unit text default 'metric',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Workouts table
create table if not exists workouts (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  date date not null,
  start_time timestamptz not null,
  end_time timestamptz,
  exercises jsonb not null default '[]',
  notes text,
  rating integer check (rating between 1 and 5),
  created_at timestamptz default now()
);

-- Workout templates
create table if not exists workout_templates (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  exercises jsonb not null default '[]',
  color text default '#22C55E',
  icon text default 'barbell',
  last_used timestamptz,
  created_at timestamptz default now()
);

-- Run sessions
create table if not exists run_sessions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  start_time timestamptz not null,
  end_time timestamptz,
  distance real not null default 0,
  duration real not null default 0,
  avg_pace real,
  avg_speed real,
  calories integer default 0,
  route jsonb default '[]',
  splits jsonb default '[]',
  elevation_gain real,
  max_speed real,
  created_at timestamptz default now()
);

-- Meal entries
create table if not exists meal_entries (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  food_item jsonb not null,
  servings real not null default 1,
  meal_type text not null check (meal_type in ('breakfast', 'lunch', 'dinner', 'snack')),
  date date not null,
  time timestamptz not null,
  created_at timestamptz default now()
);

-- Custom foods
create table if not exists custom_foods (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  brand text,
  barcode text,
  serving_size real not null,
  serving_unit text not null,
  calories real not null,
  protein real not null,
  carbs real not null,
  fat real not null,
  fiber real,
  created_at timestamptz default now()
);

-- Body measurements
create table if not exists measurements (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  weight real,
  body_fat real,
  chest real,
  waist real,
  hips real,
  bicep_left real,
  bicep_right real,
  thigh_left real,
  thigh_right real,
  created_at timestamptz default now()
);

-- Water log
create table if not exists water_log (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  amount_ml integer not null,
  created_at timestamptz default now()
);

-- Personal records
create table if not exists personal_records (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  exercise_id text not null,
  exercise_name text not null,
  weight real not null,
  reps integer not null,
  date date not null,
  estimated_1rm real not null,
  created_at timestamptz default now(),
  unique(user_id, exercise_id)
);

-- Enable Row Level Security on all tables
alter table profiles enable row level security;
alter table workouts enable row level security;
alter table workout_templates enable row level security;
alter table run_sessions enable row level security;
alter table meal_entries enable row level security;
alter table custom_foods enable row level security;
alter table measurements enable row level security;
alter table water_log enable row level security;
alter table personal_records enable row level security;

-- RLS Policies: users can only access their own data
create policy "Users can view own profile" on profiles for select using (auth.uid() = id);
create policy "Users can update own profile" on profiles for update using (auth.uid() = id);
create policy "Users can insert own profile" on profiles for insert with check (auth.uid() = id);

create policy "Users can CRUD own workouts" on workouts for all using (auth.uid() = user_id);
create policy "Users can CRUD own templates" on workout_templates for all using (auth.uid() = user_id);
create policy "Users can CRUD own runs" on run_sessions for all using (auth.uid() = user_id);
create policy "Users can CRUD own meals" on meal_entries for all using (auth.uid() = user_id);
create policy "Users can CRUD own foods" on custom_foods for all using (auth.uid() = user_id);
create policy "Users can CRUD own measurements" on measurements for all using (auth.uid() = user_id);
create policy "Users can CRUD own water" on water_log for all using (auth.uid() = user_id);
create policy "Users can CRUD own PRs" on personal_records for all using (auth.uid() = user_id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, name, avatar_url)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', 'Athlete'), new.raw_user_meta_data->>'avatar_url');
  return new;
end;
$$ language plpgsql security definer set search_path = '';

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Indexes for performance
create index if not exists idx_workouts_user_date on workouts(user_id, date desc);
create index if not exists idx_runs_user_date on run_sessions(user_id, date desc);
create index if not exists idx_meals_user_date on meal_entries(user_id, date);
create index if not exists idx_measurements_user_date on measurements(user_id, date desc);
create index if not exists idx_water_user_date on water_log(user_id, date);
