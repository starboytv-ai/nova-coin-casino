
-- Roles enum + table
create type public.app_role as enum ('admin', 'moderator', 'user');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create policy "roles readable by all" on public.user_roles for select using (true);
create policy "admins manage roles" on public.user_roles for all
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

-- Ban fields
alter table public.profiles add column banned boolean not null default false;
alter table public.profiles add column ban_reason text;

-- Grant admin to Player_1
insert into public.user_roles (user_id, role)
  values ('7a154b66-ffb1-49bf-b678-6afb7380e066', 'admin')
  on conflict do nothing;

-- Admin RPCs
create or replace function public.admin_set_coins(p_username text, p_coins bigint)
returns public.profiles language plpgsql security definer set search_path = public as $$
declare v_profile public.profiles;
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Not authorized'; end if;
  if p_coins < 0 then raise exception 'Coins must be >= 0'; end if;
  update public.profiles set coins = p_coins, updated_at = now()
    where username = p_username returning * into v_profile;
  if v_profile.id is null then raise exception 'User not found'; end if;
  return v_profile;
end; $$;

create or replace function public.admin_add_coins(p_username text, p_delta bigint)
returns public.profiles language plpgsql security definer set search_path = public as $$
declare v_profile public.profiles;
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Not authorized'; end if;
  update public.profiles set coins = greatest(0, coins + p_delta), updated_at = now()
    where username = p_username returning * into v_profile;
  if v_profile.id is null then raise exception 'User not found'; end if;
  return v_profile;
end; $$;

create or replace function public.admin_reset_stats(p_username text)
returns public.profiles language plpgsql security definer set search_path = public as $$
declare v_profile public.profiles;
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Not authorized'; end if;
  update public.profiles set total_wagered = 0, total_won = 0, games_played = 0,
    biggest_win = 0, current_streak = 0, updated_at = now()
    where username = p_username returning * into v_profile;
  if v_profile.id is null then raise exception 'User not found'; end if;
  return v_profile;
end; $$;

create or replace function public.admin_set_ban(p_username text, p_banned boolean, p_reason text default null)
returns public.profiles language plpgsql security definer set search_path = public as $$
declare v_profile public.profiles;
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Not authorized'; end if;
  update public.profiles set banned = p_banned, ban_reason = p_reason, updated_at = now()
    where username = p_username returning * into v_profile;
  if v_profile.id is null then raise exception 'User not found'; end if;
  return v_profile;
end; $$;

create or replace function public.admin_grant_role(p_username text, p_role app_role)
returns void language plpgsql security definer set search_path = public as $$
declare v_uid uuid;
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Not authorized'; end if;
  select id into v_uid from public.profiles where username = p_username;
  if v_uid is null then raise exception 'User not found'; end if;
  insert into public.user_roles (user_id, role) values (v_uid, p_role) on conflict do nothing;
end; $$;

create or replace function public.admin_revoke_role(p_username text, p_role app_role)
returns void language plpgsql security definer set search_path = public as $$
declare v_uid uuid;
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Not authorized'; end if;
  select id into v_uid from public.profiles where username = p_username;
  if v_uid is null then raise exception 'User not found'; end if;
  delete from public.user_roles where user_id = v_uid and role = p_role;
end; $$;
