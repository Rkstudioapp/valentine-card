-- Valentine's Day Digital Card Generator - Supabase Schema
-- Run this script in the Supabase SQL Editor (Dashboard -> SQL Editor -> New Query)

-- 1. Cards table
create table if not exists public.cards (
  id text primary key default substr(replace(gen_random_uuid()::text, '-', ''), 1, 12),
  partner_name text not null check (char_length(trim(partner_name)) between 1 and 80),
  message text not null check (char_length(trim(message)) between 1 and 1000),
  message_id text,
  photo_url text not null,
  photo_path text,
  is_paid boolean not null default false,
  selected_track text,
  created_at timestamptz not null default now()
);

-- Safe migration if upgrading an earlier table
alter table public.cards add column if not exists selected_track text;

create index if not exists cards_created_at_idx on public.cards (created_at desc);

-- 2. Enable Row Level Security (RLS)
alter table public.cards enable row level security;

-- Allow anyone with the link (anon role) to view a card
drop policy if exists "Public read cards" on public.cards;
create policy "Public read cards"
  on public.cards
  for select
  to anon, authenticated
  using (true);

-- Allow visitors to create cards, strictly enforcing is_paid = false on creation
drop policy if exists "Public insert free cards" on public.cards;
drop policy if exists "Public insert cards" on public.cards;
create policy "Public insert cards"
  on public.cards
  for insert
  to anon, authenticated
  with check (is_paid = false);

-- Note: No public UPDATE/DELETE policies are created.
-- Paid upgrades (setting is_paid = true) are done manually via Supabase Table Editor.

-- 3. Storage bucket for partner photos
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'card-photos',
  'card-photos',
  true,
  5242880, -- 5 MB max per image
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Storage RLS policies for card-photos
drop policy if exists "Public read card photos" on storage.objects;
create policy "Public read card photos"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'card-photos');

drop policy if exists "Public upload card photos" on storage.objects;
create policy "Public upload card photos"
  on storage.objects
  for insert
  to anon, authenticated
  with check (bucket_id = 'card-photos');
