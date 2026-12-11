-- Sign my Singer: the whole database, in one file.
-- Three tables (profiles, clips, ledger), the clip storage bucket,
-- and the functions that are the only way coins ever move.
--
-- Rule of the house: the browser can read, but it can never write a coin,
-- a value or a price. Every write goes through a function below.

-- ---------------------------------------------------------------- profiles
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  stage_name text,
  location text,
  book_me text,
  coins bigint not null default 0 check (coins >= 0),
  value bigint not null default 100 check (value >= 100),
  held_by uuid references public.profiles (id) on delete set null,
  last_paid bigint,
  discovered_by uuid references public.profiles (id) on delete set null,
  profile_paid boolean not null default false,
  clip_paid boolean not null default false,
  last_signed_at timestamptz,
  outbid_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to anon, authenticated;

create policy "Anyone can read profiles"
  on public.profiles for select
  using (true);

-- ------------------------------------------------------------------- clips
create table public.clips (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null unique references public.profiles (id) on delete cascade,
  path text not null,
  created_at timestamptz not null default now()
);
alter table public.clips enable row level security;

revoke all on table public.clips from anon, authenticated;
grant select on table public.clips to anon, authenticated;

create policy "Anyone can read clips"
  on public.clips for select
  using (true);

-- ------------------------------------------------------------------ ledger
-- One row per coin move. Rewards have no from_id: they are the only coins
-- ever made. A signing only moves coins between people.
create table public.ledger (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  kind text not null check (
    kind in ('join', 'profile', 'first_clip', 'signing_fee', 'refund', 'rise_share')
  ),
  from_id uuid references public.profiles (id) on delete set null,
  to_id uuid references public.profiles (id) on delete set null,
  singer_id uuid references public.profiles (id) on delete set null,
  amount bigint not null check (amount > 0)
);
alter table public.ledger enable row level security;

revoke all on table public.ledger from anon, authenticated;
grant select on table public.ledger to anon, authenticated;

create policy "Anyone can read the ledger"
  on public.ledger for select
  using (true);

create index ledger_to_id_idx on public.ledger (to_id, created_at desc);
create index profiles_value_idx on public.profiles (value desc);

-- ------------------------------------------------------- joining: 100 coins
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, coins) values (new.id, 100);
  insert into public.ledger (kind, to_id, singer_id, amount)
  values ('join', new.id, new.id, 100);
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ------------------------------------------------ profile: 150 coins, once
create function public.complete_profile(
  p_stage_name text,
  p_location text,
  p_book_me text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_name text := nullif(btrim(coalesce(p_stage_name, '')), '');
  v_location text := nullif(btrim(coalesce(p_location, '')), '');
  v_book text := nullif(btrim(coalesce(p_book_me, '')), '');
  v_paid boolean;
  v_reward bigint := 0;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'code', 'not_signed_in');
  end if;
  if v_name is null or v_location is null then
    return jsonb_build_object('ok', false, 'code', 'missing');
  end if;
  if char_length(v_name) > 40 or char_length(v_location) > 60
     or char_length(coalesce(v_book, '')) > 140 then
    return jsonb_build_object('ok', false, 'code', 'too_long');
  end if;

  select profile_paid into v_paid
  from public.profiles where id = v_uid for update;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'no_profile');
  end if;

  if not v_paid then
    v_reward := 150;
  end if;

  update public.profiles
  set stage_name = v_name,
      location = v_location,
      book_me = v_book,
      profile_paid = true,
      coins = coins + v_reward
  where id = v_uid;

  if v_reward > 0 then
    insert into public.ledger (kind, to_id, singer_id, amount)
    values ('profile', v_uid, v_uid, v_reward);
  end if;

  return jsonb_build_object('ok', true, 'reward', v_reward);
end;
$$;

revoke all on function public.complete_profile(text, text, text) from public, anon;
grant execute on function public.complete_profile(text, text, text) to authenticated;

-- --------------------------------------------- first clip: 365 coins, once
-- The file must already be in the singer's own folder in storage.
create function public.register_clip(p_path text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_paid boolean;
  v_reward bigint := 0;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'code', 'not_signed_in');
  end if;
  if p_path is null or split_part(p_path, '/', 1) <> v_uid::text then
    return jsonb_build_object('ok', false, 'code', 'not_your_file');
  end if;
  if not exists (
    select 1 from storage.objects o
    where o.bucket_id = 'clips' and o.name = p_path
  ) then
    return jsonb_build_object('ok', false, 'code', 'no_file');
  end if;

  select clip_paid into v_paid
  from public.profiles where id = v_uid for update;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'no_profile');
  end if;

  insert into public.clips (owner, path) values (v_uid, p_path)
  on conflict (owner) do update set path = excluded.path, created_at = now();

  if not v_paid then
    v_reward := 365;
    update public.profiles
    set clip_paid = true, coins = coins + v_reward
    where id = v_uid;
    insert into public.ledger (kind, to_id, singer_id, amount)
    values ('first_clip', v_uid, v_uid, v_reward);
  end if;

  return jsonb_build_object('ok', true, 'reward', v_reward);
end;
$$;

revoke all on function public.register_clip(text) from public, anon;
grant execute on function public.register_clip(text) to authenticated;

-- A singer can only ever remove their own clip: there is no id to pass in.
create function public.delete_clip()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_path text;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'code', 'not_signed_in');
  end if;
  delete from public.clips where owner = v_uid returning path into v_path;
  if v_path is null then
    return jsonb_build_object('ok', false, 'code', 'no_clip');
  end if;
  return jsonb_build_object('ok', true, 'path', v_path);
end;
$$;

revoke all on function public.delete_clip() from public, anon;
grant execute on function public.delete_clip() to authenticated;

-- ------------------------------------------------- "you were outbid" notice
create function public.mark_outbid_seen()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.profiles
  set outbid_seen_at = now()
  where id = (select auth.uid());
$$;

revoke all on function public.mark_outbid_seen() from public, anon;
grant execute on function public.mark_outbid_seen() to authenticated;

-- ------------------------------------------------------------- the signing
-- One action, all or nothing:
--   the signer pays the singer's current price,
--   the outbid signer gets back what they paid plus half the rise,
--   the singer gets the rest (including the odd coin),
--   the singer's value rises 25%, rounded up,
--   and every coin move is written to the ledger.
-- Whole numbers only. The browser sends the price it saw; if the price has
-- moved, nobody is charged.
create function public.sign_singer(p_singer uuid, p_seen_price bigint)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_singer public.profiles%rowtype;
  v_signer public.profiles%rowtype;
  v_price bigint;
  v_rise bigint;
  v_to_previous bigint;
  v_to_singer bigint;
  v_new_value bigint;
  v_now timestamptz;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'code', 'not_signed_in');
  end if;
  if p_singer is null or p_seen_price is null then
    return jsonb_build_object('ok', false, 'code', 'bad_request');
  end if;
  if p_singer = v_uid then
    return jsonb_build_object('ok', false, 'code', 'self');
  end if;

  -- One signing at a time, across the whole app. Simple, and it makes
  -- "exactly one winner" true by construction. The lock ends with the
  -- transaction.
  perform pg_advisory_xact_lock(615);
  v_now := clock_timestamp();

  select * into v_singer from public.profiles where id = p_singer for update;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'no_singer');
  end if;
  select * into v_signer from public.profiles where id = v_uid for update;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'no_profile');
  end if;

  if v_singer.held_by = v_uid then
    return jsonb_build_object('ok', false, 'code', 'already_yours');
  end if;

  v_price := v_singer.value;
  if p_seen_price <> v_price then
    return jsonb_build_object(
      'ok', false,
      'code', case when v_singer.held_by is null then 'price_changed' else 'beaten' end,
      'price', v_price
    );
  end if;

  if v_signer.last_signed_at is not null
     and v_now - v_signer.last_signed_at < interval '5 seconds' then
    return jsonb_build_object('ok', false, 'code', 'too_fast');
  end if;

  if v_signer.coins < v_price then
    return jsonb_build_object(
      'ok', false, 'code', 'short', 'need', v_price - v_signer.coins
    );
  end if;

  if v_singer.held_by is null then
    -- First signing (or the last holder left): the whole fee goes to the singer.
    v_to_previous := 0;
    v_to_singer := v_price;
  else
    v_rise := v_price - coalesce(v_singer.last_paid, v_price);
    v_to_previous := coalesce(v_singer.last_paid, 0) + (v_rise / 2);
    v_to_singer := v_price - v_to_previous;
  end if;

  -- 25% up, rounded up, in whole numbers: ceil(price * 125 / 100).
  v_new_value := (v_price * 125 + 99) / 100;

  update public.profiles
  set coins = coins - v_price, last_signed_at = v_now
  where id = v_uid;

  if v_to_previous > 0 then
    update public.profiles
    set coins = coins + v_to_previous
    where id = v_singer.held_by;

    insert into public.ledger (kind, from_id, to_id, singer_id, amount)
    values ('refund', v_uid, v_singer.held_by, p_singer, v_singer.last_paid);
    if v_to_previous - v_singer.last_paid > 0 then
      insert into public.ledger (kind, from_id, to_id, singer_id, amount)
      values ('rise_share', v_uid, v_singer.held_by, p_singer,
              v_to_previous - v_singer.last_paid);
    end if;
  end if;

  update public.profiles
  set coins = coins + v_to_singer,
      value = v_new_value,
      held_by = v_uid,
      last_paid = v_price,
      discovered_by = coalesce(discovered_by, v_uid)
  where id = p_singer;

  if v_to_singer > 0 then
    insert into public.ledger (kind, from_id, to_id, singer_id, amount)
    values ('signing_fee', v_uid, p_singer, p_singer, v_to_singer);
  end if;

  return jsonb_build_object(
    'ok', true,
    'paid', v_price,
    'new_value', v_new_value,
    'first', v_singer.discovered_by is null,
    'singer_name', v_singer.stage_name
  );
end;
$$;

revoke all on function public.sign_singer(uuid, bigint) from public, anon;
grant execute on function public.sign_singer(uuid, bigint) to authenticated;

-- ------------------------------------------------------------ clip storage
-- Public to watch. A singer can only put files in, and take files out of,
-- the folder named after their own id. 25 MB, video only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'clips', 'clips', true, 26214400,
  array['video/mp4', 'video/webm', 'video/quicktime']
);

create policy "Singers add clips to their own folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'clips'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Singers see their own clip files"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'clips'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Singers remove their own clip files"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'clips'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
