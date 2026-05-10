
-- Profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  coins bigint not null default 1000,
  total_won bigint not null default 0,
  total_wagered bigint not null default 0,
  games_played integer not null default 0,
  biggest_win bigint not null default 0,
  current_streak integer not null default 0,
  last_daily_claim timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

create policy "profiles readable by all" on public.profiles
  for select using (true);
create policy "users update own profile" on public.profiles
  for update using (auth.uid() = id);
create policy "users insert own profile" on public.profiles
  for insert with check (auth.uid() = id);

-- Game history
create table public.game_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  game text not null,
  bet bigint not null,
  payout bigint not null,
  result text,
  created_at timestamptz not null default now()
);
alter table public.game_history enable row level security;
create policy "users read own history" on public.game_history
  for select using (auth.uid() = user_id);
create policy "users insert own history" on public.game_history
  for insert with check (auth.uid() = user_id);
create index on public.game_history(user_id, created_at desc);

-- Achievements
create table public.achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  code text not null,
  unlocked_at timestamptz not null default now(),
  unique(user_id, code)
);
alter table public.achievements enable row level security;
create policy "users read own achievements" on public.achievements
  for select using (auth.uid() = user_id);
create policy "users insert own achievements" on public.achievements
  for insert with check (auth.uid() = user_id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, username)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Atomic balance change RPC
create or replace function public.apply_game_result(
  p_game text,
  p_bet bigint,
  p_payout bigint,
  p_result text
) returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_profile public.profiles;
begin
  if v_user is null then
    raise exception 'Not authenticated';
  end if;
  if p_bet < 0 or p_payout < 0 then
    raise exception 'Invalid amounts';
  end if;

  update public.profiles
    set coins = coins - p_bet + p_payout,
        total_wagered = total_wagered + p_bet,
        total_won = total_won + p_payout,
        games_played = games_played + 1,
        biggest_win = greatest(biggest_win, p_payout - p_bet),
        updated_at = now()
    where id = v_user and coins >= p_bet
    returning * into v_profile;

  if v_profile.id is null then
    raise exception 'Insufficient coins';
  end if;

  insert into public.game_history(user_id, game, bet, payout, result)
    values (v_user, p_game, p_bet, p_payout, p_result);

  return v_profile;
end;
$$;

-- Daily reward RPC
create or replace function public.claim_daily_reward()
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_profile public.profiles;
  v_reward bigint;
  v_streak integer;
  v_hours numeric;
begin
  if v_user is null then raise exception 'Not authenticated'; end if;

  select * into v_profile from public.profiles where id = v_user for update;

  if v_profile.last_daily_claim is not null then
    v_hours := extract(epoch from (now() - v_profile.last_daily_claim))/3600;
    if v_hours < 20 then
      raise exception 'Daily reward not ready yet';
    end if;
    if v_hours > 48 then
      v_streak := 1;
    else
      v_streak := v_profile.current_streak + 1;
    end if;
  else
    v_streak := 1;
  end if;

  v_reward := 500 + (least(v_streak, 7) - 1) * 250;

  update public.profiles
    set coins = coins + v_reward,
        current_streak = v_streak,
        last_daily_claim = now(),
        updated_at = now()
    where id = v_user
    returning * into v_profile;

  insert into public.game_history(user_id, game, bet, payout, result)
    values (v_user, 'daily', 0, v_reward, 'streak ' || v_streak);

  return v_profile;
end;
$$;
