-- ============================================================
-- BudgetTracker — Supabase Database Schema
-- Run this in: Supabase Dashboard → SQL Editor → New query
-- ============================================================

-- 1. EXPENSES
create table if not exists expenses (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  description text not null,
  amount      numeric(12, 2) not null check (amount > 0),
  category    text not null default 'other',
  date        date not null,
  created_at  timestamptz default now()
);

-- 2. BUDGETS  (one row per user per month)
create table if not exists budgets (
  id       uuid primary key default gen_random_uuid(),
  user_id  uuid not null references auth.users(id) on delete cascade,
  year     int  not null,
  month    int  not null check (month between 0 and 11),
  amount   numeric(12, 2) not null check (amount >= 0),
  unique (user_id, year, month)
);

-- 3. BANK ACCOUNTS  (one row per user)
create table if not exists bank_accounts (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade unique,
  balance    numeric(12, 2) not null default 0,
  updated_at timestamptz default now()
);

-- 4. BANK TRANSACTIONS
create table if not exists bank_transactions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  description text not null,
  amount      numeric(12, 2) not null check (amount > 0),
  type        text not null check (type in ('credit', 'debit')),
  date        date not null,
  created_at  timestamptz default now()
);

-- ============================================================
-- Row Level Security — users can only see their own data
-- ============================================================

alter table expenses          enable row level security;
alter table budgets           enable row level security;
alter table bank_accounts     enable row level security;
alter table bank_transactions enable row level security;

-- expenses
create policy "Users manage own expenses" on expenses
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- budgets
create policy "Users manage own budgets" on budgets
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- bank_accounts
create policy "Users manage own bank account" on bank_accounts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- bank_transactions
create policy "Users manage own bank transactions" on bank_transactions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================
-- Indexes for common queries
-- ============================================================

create index if not exists expenses_user_date      on expenses (user_id, date);
create index if not exists bank_tx_user_date       on bank_transactions (user_id, date desc);
create index if not exists budgets_user_year_month on budgets (user_id, year, month);
