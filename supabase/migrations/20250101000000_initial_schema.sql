-- Enable required extensions
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- Custom types
create type cycle_type as enum ('monthly', 'weekly');
create type cycle_status as enum ('planning', 'active', 'completed');
create type member_role as enum ('owner', 'editor', 'viewer');
create type store_type as enum ('supermarket', 'wet_market', 'online', 'other');
create type waste_reason as enum ('spoiled', 'expired', 'damaged', 'other');
create type cadence_type as enum ('monthly', 'weekly');

-- Core tables
create table households (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  currency text not null default 'tk',
  locale text not null default 'en-BD',
  timezone text not null default 'Asia/Dhaka',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table household_members (
  id uuid primary key default gen_random_uuid(),
  household_id uuid references households(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  role text not null default 'editor',
  joined_at timestamptz default now(),
  unique (household_id, user_id)
);

create table stores (
  id uuid primary key default gen_random_uuid(),
  household_id uuid references households(id) on delete cascade,
  name text not null,
  type text not null default 'supermarket',
  color text default '#3b82f6',
  is_default boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table categories (
  id uuid primary key default gen_random_uuid(),
  household_id uuid references households(id) on delete cascade,
  name text not null,
  icon text,
  sort_order int default 0,
  created_at timestamptz default now()
);

create table item_templates (
  id uuid primary key default gen_random_uuid(),
  household_id uuid references households(id) on delete cascade,
  category_id uuid references categories(id) on delete set null,
  name text not null,
  unit text not null,
  default_qty numeric not null default 1,
  default_price_cents int,
  cadence cadence_type not null,
  preferred_store_id uuid references stores(id) on delete set null,
  is_active boolean default true,
  sort_order int default 0,
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table item_prices (
  id uuid primary key default gen_random_uuid(),
  item_template_id uuid references item_templates(id) on delete cascade,
  store_id uuid references stores(id) on delete cascade,
  price_cents int not null,
  updated_at timestamptz default now(),
  unique (item_template_id, store_id)
);

create table cycles (
  id uuid primary key default gen_random_uuid(),
  household_id uuid references households(id) on delete cascade,
  type cadence_type not null,
  period_key text not null,
  status text check (status in ('planning', 'active', 'completed')) default 'planning',
  budget_cents int,
  starts_at date not null,
  ends_at date not null,
  created_at timestamptz default now(),
  completed_at timestamptz,
  unique (household_id, type, period_key)
);

create table cycle_items (
  id uuid primary key default gen_random_uuid(),
  cycle_id uuid references cycles(id) on delete cascade,
  item_template_id uuid references item_templates(id) on delete set null,
  name text not null,
  category text,
  unit text not null,
  planned_qty numeric not null default 1,
  planned_price_cents int,
  actual_qty numeric,
  actual_price_cents int,
  actual_store_id uuid references stores(id) on delete set null,
  checked boolean default false,
  checked_at timestamptz,
  checked_by uuid references auth.users(id) on delete set null,
  notes text,
  sort_order int default 0
);

create table pantry_items (
  id uuid primary key default gen_random_uuid(),
  household_id uuid references households(id) on delete cascade,
  item_template_id uuid references item_templates(id) on delete cascade,
  qty_on_hand numeric not null default 0,
  unit text not null,
  last_updated timestamptz default now(),
  min_threshold numeric,
  location text,
  expires_at date,
  unique (household_id, item_template_id, location)
);

create table waste_log (
  id uuid primary key default gen_random_uuid(),
  household_id uuid references households(id) on delete cascade,
  item_template_id uuid references item_templates(id) on delete set null,
  name text,
  qty_wasted numeric not null,
  unit text not null,
  reason text check (reason in ('spoiled', 'expired', 'damaged', 'other')) default 'spoiled',
  cost_cents int,
  logged_at timestamptz default now(),
  logged_by uuid references auth.users(id) on delete set null
);

create table budget_alerts (
  id uuid primary key default gen_random_uuid(),
  household_id uuid references households(id) on delete cascade,
  cycle_type cadence_type not null,
  threshold_percent int default 80,
  notify_via text[] default array['push', 'in_app'],
  enabled boolean default true,
  created_at timestamptz default now()
);

create table shopping_reminders (
  id uuid primary key default gen_random_uuid(),
  household_id uuid references households(id) on delete cascade,
  cycle_type cadence_type not null,
  day_of_week int check (day_of_week between 0 and 6),
  time_of_day time not null,
  message text,
  enabled boolean default true,
  created_at timestamptz default now()
);

-- Indexes for performance
create index idx_item_templates_household on item_templates(household_id);
create index idx_item_templates_cadence on item_templates(cadence);
create index idx_item_prices_template on item_prices(item_template_id);
create index idx_cycles_household_type on cycles(household_id, type);
create index idx_cycles_period on cycles(period_key);
create index idx_cycle_items_cycle on cycle_items(cycle_id);
create index idx_cycle_items_template on cycle_items(item_template_id);
create index idx_pantry_household on pantry_items(household_id);
create index idx_pantry_template on pantry_items(item_template_id);
create index idx_waste_log_household on waste_log(household_id);
create index idx_waste_log_item on waste_log(item_template_id);
create index idx_budget_alerts_household on budget_alerts(household_id);
create index idx_shopping_reminders_household on shopping_reminders(household_id);

-- Enable Row Level Security
alter table households enable row level security;
alter table household_members enable row level security;
alter table stores enable row level security;
alter table categories enable row level security;
alter table item_templates enable row level security;
alter table item_prices enable row level security;
alter table cycles enable row level security;
alter table cycle_items enable row level security;
alter table pantry_items enable row level security;
alter table waste_log enable row level security;
alter table budget_alerts enable row level security;
alter table shopping_reminders enable row level security;

-- RLS Policies
-- Households: members can read their household
create policy "Members can read household" on households
  for select using (
    exists (
      select 1 from household_members hm
      where hm.household_id = households.id
      and hm.user_id = auth.uid()
    )
  );

create policy "Owner can update household" on households
  for update using (
    exists (
      select 1 from household_members hm
      where hm.household_id = households.id
      and hm.user_id = auth.uid()
      and hm.role = 'owner'
    )
  );

-- Household members
create policy "Members can read household members" on household_members
  for select using (
    exists (
      select 1 from household_members hm
      where hm.household_id = household_members.household_id
      and hm.user_id = auth.uid()
    )
  );

create policy "Owner can manage members" on household_members
  for all using (
    exists (
      select 1 from household_members hm
      where hm.household_id = household_members.household_id
      and hm.user_id = auth.uid()
      and hm.role = 'owner'
    )
  );

-- Stores
create policy "Members can read stores" on stores
  for select using (
    exists (
      select 1 from household_members hm
      where hm.household_id = stores.household_id
      and hm.user_id = auth.uid()
    )
  );

create policy "Editors can manage stores" on stores
  for all using (
    exists (
      select 1 from household_members hm
      where hm.household_id = stores.household_id
      and hm.user_id = auth.uid()
      and hm.role in ('owner', 'editor')
    )
  );

-- Categories
create policy "Members can read categories" on categories
  for select using (
    exists (
      select 1 from household_members hm
      where hm.household_id = categories.household_id
      and hm.user_id = auth.uid()
    )
  );

create policy "Editors can manage categories" on categories
  for all using (
    exists (
      select 1 from household_members hm
      where hm.household_id = categories.household_id
      and hm.user_id = auth.uid()
      and hm.role in ('owner', 'editor')
    )
  );

-- Item templates
create policy "Members can read item templates" on item_templates
  for select using (
    exists (
      select 1 from household_members hm
      where hm.household_id = item_templates.household_id
      and hm.user_id = auth.uid()
    )
  );

create policy "Editors can manage item templates" on item_templates
  for all using (
    exists (
      select 1 from household_members hm
      where hm.household_id = item_templates.household_id
      and hm.user_id = auth.uid()
      and hm.role in ('owner', 'editor')
    )
  );

-- Item prices
create policy "Members can read item prices" on item_prices
  for select using (
    exists (
      select 1 from household_members hm
      join item_templates it on it.id = item_prices.item_template_id
      where hm.household_id = it.household_id
      and hm.user_id = auth.uid()
    )
  );

create policy "Editors can manage item prices" on item_prices
  for all using (
    exists (
      select 1 from household_members hm
      join item_templates it on it.id = item_prices.item_template_id
      where hm.household_id = it.household_id
      and hm.user_id = auth.uid()
      and hm.role in ('owner', 'editor')
    )
  );

-- Cycles
create policy "Members can read cycles" on cycles
  for select using (
    exists (
      select 1 from household_members hm
      where hm.household_id = cycles.household_id
      and hm.user_id = auth.uid()
    )
  );

create policy "Editors can manage cycles" on cycles
  for all using (
    exists (
      select 1 from household_members hm
      where hm.household_id = cycles.household_id
      and hm.user_id = auth.uid()
      and hm.role in ('owner', 'editor')
    )
  );

-- Cycle items
create policy "Members can read cycle items" on cycle_items
  for select using (
    exists (
      select 1 from household_members hm
      join cycles c on c.id = cycle_items.cycle_id
      where hm.household_id = c.household_id
      and hm.user_id = auth.uid()
    )
  );

create policy "Editors can manage cycle items" on cycle_items
  for all using (
    exists (
      select 1 from household_members hm
      join cycles c on c.id = cycle_items.cycle_id
      where hm.household_id = c.household_id
      and hm.user_id = auth.uid()
      and hm.role in ('owner', 'editor')
    )
  );

-- Pantry items
create policy "Members can read pantry" on pantry_items
  for select using (
    exists (
      select 1 from household_members hm
      where hm.household_id = pantry_items.household_id
      and hm.user_id = auth.uid()
    )
  );

create policy "Editors can manage pantry" on pantry_items
  for all using (
    exists (
      select 1 from household_members hm
      where hm.household_id = pantry_items.household_id
      and hm.user_id = auth.uid()
      and hm.role in ('owner', 'editor')
    )
  );

-- Waste log
create policy "Members can read waste log" on waste_log
  for select using (
    exists (
      select 1 from household_members hm
      where hm.household_id = waste_log.household_id
      and hm.user_id = auth.uid()
    )
  );

create policy "Editors can manage waste log" on waste_log
  for all using (
    exists (
      select 1 from household_members hm
      where hm.household_id = waste_log.household_id
      and hm.user_id = auth.uid()
      and hm.role in ('owner', 'editor')
    )
  );

-- Budget alerts
create policy "Members can read budget alerts" on budget_alerts
  for select using (
    exists (
      select 1 from household_members hm
      where hm.household_id = budget_alerts.household_id
      and hm.user_id = auth.uid()
    )
  );

create policy "Editors can manage budget alerts" on budget_alerts
  for all using (
    exists (
      select 1 from household_members hm
      where hm.household_id = budget_alerts.household_id
      and hm.user_id = auth.uid()
      and hm.role in ('owner', 'editor')
    )
  );

-- Shopping reminders
create policy "Members can read shopping reminders" on shopping_reminders
  for select using (
    exists (
      select 1 from household_members hm
      where hm.household_id = shopping_reminders.household_id
      and hm.user_id = auth.uid()
    )
  );

create policy "Editors can manage shopping reminders" on shopping_reminders
  for all using (
    exists (
      select 1 from household_members hm
      where hm.household_id = shopping_reminders.household_id
      and hm.user_id = auth.uid()
      and hm.role in ('owner', 'editor')
    )
  );

-- Updated at trigger function
create or replace function update_updated_at_column()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger update_households_updated_at before update on households
  for each row execute function update_updated_at_column();

create trigger update_stores_updated_at before update on stores
  for each row execute function update_updated_at_column();

create trigger update_categories_updated_at before update on categories
  for each row execute function update_updated_at_column();

create trigger update_item_templates_updated_at before update on item_templates
  for each row execute function update_updated_at_column();

create trigger update_stores_updated_at_2 before update on stores
  for each row execute function update_updated_at_column();