/**
 * Initial schema: users, workouts, rep_events, plus the invariants from the
 * README "Schema Highlights", enforced in the database.
 *
 * Error codes raised by the triggers (mapped to HTTP errors in src/lib/api/response.ts):
 *   CT001  rep out of order (wrong movement for this point in the round)
 *   CT002  rep outside the time cap, or arrived after the 60 s grace
 *   CT003  workout not live (reps only while in_progress, or completed within grace)
 *   CT004  rep change not allowed (append-only, void rules, no deletes)
 *   CT005  workouts.total_reps is trigger-maintained
 *   CT006  invalid workout change (status transition, immutable column)
 *
 * The round shape (5 / 10 / 15 = 30) lives in src/lib/cindy.ts for the app;
 * cindy_expected_movement() below must match it.
 *
 * Access: the app reads and writes through its own server (Drizzle, as the
 * table owner). The Data API roles (anon, authenticated) get no table access;
 * RLS policies are defined anyway as a second line of defence.
 */

/** @param {import('node-pg-migrate').MigrationBuilder} pgm */
exports.up = (pgm) => {
  pgm.sql(`
-- Enums -----------------------------------------------------------------------

create type public.workout_status as enum ('setup', 'in_progress', 'completed', 'abandoned');
create type public.workout_scaling as enum ('rx', 'scaled');
create type public.movement as enum ('pull_up', 'push_up', 'squat');
create type public.rep_source as enum ('camera', 'manual');
create type public.voided_reason as enum ('manual_undo', 'review');

-- Tables ----------------------------------------------------------------------

create table public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  welcome_sent_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  status public.workout_status not null default 'setup',
  scaling public.workout_scaling not null default 'rx',
  notes text,
  time_cap_seconds integer not null default 1200,
  started_at timestamptz,
  ended_at timestamptz,
  total_reps integer not null default 0,
  created_at timestamptz not null default now(),
  constraint ck_workouts_time_cap_positive check (time_cap_seconds > 0),
  constraint ck_workouts_total_reps_non_negative check (total_reps >= 0),
  constraint ck_workouts_started check (status in ('setup', 'abandoned') or started_at is not null),
  constraint ck_workouts_ended check (status not in ('completed', 'abandoned') or ended_at is not null)
);

create unique index uq_workouts_one_in_progress_per_user
  on public.workouts (user_id) where status = 'in_progress';
create index ix_workouts_user_created on public.workouts (user_id, created_at desc);

create table public.rep_events (
  id uuid primary key default gen_random_uuid(),
  workout_id uuid not null references public.workouts (id) on delete cascade,
  client_event_id uuid not null,
  movement public.movement not null,
  source public.rep_source not null,
  confidence real,
  performed_at timestamptz not null,
  created_at timestamptz not null default now(),
  voided_at timestamptz,
  voided_reason public.voided_reason,
  constraint uq_rep_events_workout_client_event unique (workout_id, client_event_id),
  constraint ck_rep_events_confidence check (
    (source = 'manual' and confidence is null)
    or (source = 'camera' and confidence between 0 and 1)
  ),
  constraint ck_rep_events_voided check ((voided_at is null) = (voided_reason is null))
);

create index ix_rep_events_workout_performed on public.rep_events (workout_id, performed_at);

-- Cindy helpers ---------------------------------------------------------------

-- Which movement the next rep must be, given the reps already counted.
-- Must match ROUND in src/lib/cindy.ts: 5 pull-ups, 10 push-ups, 15 squats.
create function public.cindy_expected_movement(reps_done integer)
returns public.movement
language sql immutable
set search_path = ''
as $fn$
  select case
    when reps_done % 30 < 5 then 'pull_up'::public.movement
    when reps_done % 30 < 15 then 'push_up'::public.movement
    else 'squat'::public.movement
  end
$fn$;

-- Raises CT001 unless the workout's non-voided reps (optionally without one)
-- follow the Cindy order.
create function public.cindy_check_rep_sequence(p_workout_id uuid, p_without uuid default null)
returns void
language plpgsql
set search_path = ''
as $fn$
declare
  r record;
  i integer := 0;
begin
  for r in
    select id, movement from public.rep_events
    where workout_id = p_workout_id
      and voided_at is null
      and id is distinct from p_without
    order by performed_at, created_at, id
  loop
    if r.movement <> public.cindy_expected_movement(i) then
      raise exception using
        errcode = 'CT001',
        message = format('Rep %s would be a %s, but Cindy expects a %s there.',
                         i + 1, r.movement, public.cindy_expected_movement(i));
    end if;
    i := i + 1;
  end loop;
end
$fn$;

-- users: created from auth.users -----------------------------------------------

create function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  insert into public.users (id, display_name)
  values (new.id, nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''))
  on conflict (id) do nothing;
  return new;
end
$fn$;

create trigger trg_on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- Accounts that already exist (e.g. created in the dashboard before this migration).
insert into public.users (id) select id from auth.users on conflict (id) do nothing;

-- workouts: lifecycle ----------------------------------------------------------

create function public.check_workout_insert()
returns trigger
language plpgsql
set search_path = ''
as $fn$
begin
  if new.status <> 'setup' or new.total_reps <> 0
     or new.started_at is not null or new.ended_at is not null then
    raise exception using errcode = 'CT006',
      message = 'A workout is created in setup, with no start time and no reps.';
  end if;
  return new;
end
$fn$;

create trigger trg_check_workout_insert
  before insert on public.workouts
  for each row execute function public.check_workout_insert();

create function public.check_workout_update()
returns trigger
language plpgsql
set search_path = ''
as $fn$
begin
  -- total_reps only changes from trg_sync_total_reps (nested trigger call).
  if new.total_reps is distinct from old.total_reps and pg_trigger_depth() < 2 then
    raise exception using errcode = 'CT005',
      message = 'total_reps is maintained by the database; log or void reps instead.';
  end if;

  if new.user_id is distinct from old.user_id or new.created_at is distinct from old.created_at then
    raise exception using errcode = 'CT006', message = 'user_id and created_at cannot change.';
  end if;

  if new.status is distinct from old.status then
    if (old.status, new.status) not in (
      ('setup'::public.workout_status, 'in_progress'::public.workout_status),
      ('setup', 'abandoned'),
      ('in_progress', 'completed'),
      ('in_progress', 'abandoned')
    ) then
      raise exception using errcode = 'CT006',
        message = format('A workout cannot go from %s to %s.', old.status, new.status);
    end if;

    -- The server's clock is the source of truth for start and end.
    if new.status = 'in_progress' then
      new.started_at := now();
    else
      new.ended_at := now();
    end if;
  elsif new.started_at is distinct from old.started_at or new.ended_at is distinct from old.ended_at then
    raise exception using errcode = 'CT006',
      message = 'started_at and ended_at are set by status changes only.';
  end if;

  if new.time_cap_seconds is distinct from old.time_cap_seconds and old.status <> 'setup' then
    raise exception using errcode = 'CT006', message = 'The time cap cannot change once started.';
  end if;

  if new.scaling is distinct from old.scaling and old.status <> 'setup' then
    raise exception using errcode = 'CT006', message = 'Rx or Scaled cannot change once started.';
  end if;

  return new;
end
$fn$;

create trigger trg_check_workout_update
  before update on public.workouts
  for each row execute function public.check_workout_update();

-- rep_events: order and time cap on insert ------------------------------------

create function public.check_rep_order()
returns trigger
language plpgsql
set search_path = ''
as $fn$
declare
  w public.workouts;
  cap_at timestamptz;
  last_at timestamptz;
begin
  -- Serialise reps for one workout so the order check sees every earlier rep.
  select * into w from public.workouts where id = new.workout_id for update;
  if not found then
    raise exception using errcode = 'CT003', message = 'Workout not found.';
  end if;

  -- A retry of a rep already stored: let ON CONFLICT DO NOTHING skip it.
  if exists (
    select 1 from public.rep_events
    where workout_id = new.workout_id and client_event_id = new.client_event_id
  ) then
    return new;
  end if;

  if new.voided_at is not null then
    raise exception using errcode = 'CT004', message = 'A new rep cannot already be voided.';
  end if;

  -- completed is allowed so reps queued offline still land within the grace period.
  if w.status not in ('in_progress', 'completed') then
    raise exception using errcode = 'CT003',
      message = format('Reps can only be logged during a workout (this one is %s).', w.status);
  end if;

  cap_at := w.started_at + make_interval(secs => w.time_cap_seconds);
  if new.performed_at < w.started_at or new.performed_at > cap_at then
    raise exception using errcode = 'CT002', message = 'This rep is outside the time cap.';
  end if;
  if now() > cap_at + interval '60 seconds' then
    raise exception using errcode = 'CT002', message = 'This rep arrived after the time cap grace period.';
  end if;

  select max(performed_at) into last_at
  from public.rep_events
  where workout_id = new.workout_id and voided_at is null;
  if last_at is not null and new.performed_at < last_at then
    raise exception using errcode = 'CT001', message = 'This rep is older than the last counted rep.';
  end if;

  if new.movement <> public.cindy_expected_movement(w.total_reps) then
    raise exception using errcode = 'CT001',
      message = format('Rep %s must be a %s, not a %s.',
                       w.total_reps + 1, public.cindy_expected_movement(w.total_reps), new.movement);
  end if;

  return new;
end
$fn$;

create trigger trg_check_rep_order
  before insert on public.rep_events
  for each row execute function public.check_rep_order();

-- rep_events: void rules -------------------------------------------------------

create function public.check_rep_void()
returns trigger
language plpgsql
set search_path = ''
as $fn$
declare
  w public.workouts;
  latest uuid;
begin
  if (new.id, new.workout_id, new.client_event_id, new.movement, new.source,
      new.confidence, new.performed_at, new.created_at)
     is distinct from
     (old.id, old.workout_id, old.client_event_id, old.movement, old.source,
      old.confidence, old.performed_at, old.created_at) then
    raise exception using errcode = 'CT004', message = 'Reps cannot be edited, only voided.';
  end if;

  if old.voided_at is not null then
    raise exception using errcode = 'CT004', message = 'This rep is already voided.';
  end if;
  if new.voided_at is null or new.voided_reason is null then
    raise exception using errcode = 'CT004', message = 'Voiding sets both voided_at and voided_reason.';
  end if;

  select * into w from public.workouts where id = old.workout_id for update;

  if new.voided_reason = 'manual_undo' then
    if w.status <> 'in_progress' then
      raise exception using errcode = 'CT004', message = 'Undo only works during the workout.';
    end if;
    select id into latest
    from public.rep_events
    where workout_id = old.workout_id and voided_at is null
    order by performed_at desc, created_at desc, id desc
    limit 1;
    if latest is distinct from old.id then
      raise exception using errcode = 'CT004', message = 'Only the latest rep can be undone.';
    end if;
  else -- review
    if w.status <> 'completed' then
      raise exception using errcode = 'CT004', message = 'Review voids only work after the workout is finished.';
    end if;
    perform public.cindy_check_rep_sequence(old.workout_id, old.id);
  end if;

  return new;
end
$fn$;

create trigger trg_check_rep_void
  before update on public.rep_events
  for each row execute function public.check_rep_void();

-- Corrections void, never delete. Cascades (account deletion) still work:
-- they run inside the foreign key's trigger, so the depth is 2 or more.
create function public.prevent_rep_delete()
returns trigger
language plpgsql
set search_path = ''
as $fn$
begin
  if pg_trigger_depth() < 2 then
    raise exception using errcode = 'CT004', message = 'Reps are never deleted; void them instead.';
  end if;
  return old;
end
$fn$;

create trigger trg_prevent_rep_delete
  before delete on public.rep_events
  for each row execute function public.prevent_rep_delete();

-- rep_events: total_reps ---------------------------------------------------------

create function public.sync_total_reps()
returns trigger
language plpgsql
set search_path = ''
as $fn$
begin
  update public.workouts
  set total_reps = (
    select count(*) from public.rep_events
    where workout_id = new.workout_id and voided_at is null
  )
  where id = new.workout_id;
  return null;
end
$fn$;

create trigger trg_sync_total_reps
  after insert or update of voided_at on public.rep_events
  for each row execute function public.sync_total_reps();

-- Row Level Security -------------------------------------------------------------

alter table public.users enable row level security;
alter table public.workouts enable row level security;
alter table public.rep_events enable row level security;

create policy users_select_own on public.users
  for select to authenticated using ((select auth.uid()) = id);
create policy users_update_own on public.users
  for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy workouts_select_own on public.workouts
  for select to authenticated using ((select auth.uid()) = user_id);
create policy workouts_insert_own on public.workouts
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy workouts_update_own on public.workouts
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy rep_events_select_own on public.rep_events
  for select to authenticated using (exists (
    select 1 from public.workouts w where w.id = workout_id and w.user_id = (select auth.uid())
  ));
create policy rep_events_insert_own on public.rep_events
  for insert to authenticated with check (exists (
    select 1 from public.workouts w where w.id = workout_id and w.user_id = (select auth.uid())
  ));
create policy rep_events_update_own on public.rep_events
  for update to authenticated
  using (exists (
    select 1 from public.workouts w where w.id = workout_id and w.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.workouts w where w.id = workout_id and w.user_id = (select auth.uid())
  ));

-- Data API: no direct access. The app goes through its own server.
revoke all on public.users, public.workouts, public.rep_events from anon, authenticated;
revoke all on public.pgmigrations from anon, authenticated;
revoke execute on function
  public.cindy_expected_movement(integer),
  public.cindy_check_rep_sequence(uuid, uuid),
  public.handle_new_auth_user(),
  public.check_workout_insert(),
  public.check_workout_update(),
  public.check_rep_order(),
  public.check_rep_void(),
  public.prevent_rep_delete(),
  public.sync_total_reps()
from public, anon, authenticated;
`);
};

/** @param {import('node-pg-migrate').MigrationBuilder} pgm */
exports.down = (pgm) => {
  pgm.sql(`
drop trigger if exists trg_on_auth_user_created on auth.users;
drop table if exists public.rep_events;
drop table if exists public.workouts;
drop table if exists public.users;
drop function if exists
  public.handle_new_auth_user(),
  public.check_workout_insert(),
  public.check_workout_update(),
  public.check_rep_order(),
  public.check_rep_void(),
  public.prevent_rep_delete(),
  public.sync_total_reps(),
  public.cindy_check_rep_sequence(uuid, uuid),
  public.cindy_expected_movement(integer);
drop type if exists
  public.voided_reason,
  public.rep_source,
  public.movement,
  public.workout_scaling,
  public.workout_status;
`);
};
