/**
 * Initial CindyTracker schema: users, workouts, set_events, triggers, RLS.
 *
 * The round structure (5 / 10 / 15, 30 per round) and the 15-second grace
 * period mirror src/lib/cindy.ts. Change both together, in a NEW migration.
 *
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
exports.up = (pgm) => {
  // ---------- enums ----------
  pgm.createType("workout_status", ["in_progress", "completed", "abandoned"]);
  pgm.createType("workout_scaling", ["rx", "scaled"]);
  pgm.createType("movement", ["pull_up", "push_up", "squat"]);

  // ---------- users ----------
  pgm.createTable("users", {
    id: {
      type: "uuid",
      primaryKey: true,
      references: { schema: "auth", name: "users" },
      onDelete: "CASCADE",
    },
    display_name: { type: "text" },
    welcome_sent_at: { type: "timestamptz" },
    created_at: { type: "timestamptz", notNull: true, default: pgm.func("now()") },
    updated_at: { type: "timestamptz", notNull: true, default: pgm.func("now()") },
  });
  pgm.addConstraint("users", "chk_users_display_name_length", {
    check: "display_name IS NULL OR char_length(display_name) BETWEEN 1 AND 60",
  });

  // ---------- workouts ----------
  pgm.createTable("workouts", {
    id: { type: "uuid", primaryKey: true, default: pgm.func("gen_random_uuid()") },
    user_id: {
      type: "uuid",
      notNull: true,
      references: "users",
      onDelete: "CASCADE",
    },
    status: { type: "workout_status", notNull: true, default: "in_progress" },
    scaling: { type: "workout_scaling", notNull: true, default: "rx" },
    notes: { type: "text" },
    time_cap_seconds: { type: "integer", notNull: true, default: 1200 },
    started_at: { type: "timestamptz", notNull: true, default: pgm.func("now()") },
    ended_at: { type: "timestamptz" },
    total_reps: { type: "integer", notNull: true, default: 0 },
    created_at: { type: "timestamptz", notNull: true, default: pgm.func("now()") },
    updated_at: { type: "timestamptz", notNull: true, default: pgm.func("now()") },
  });
  pgm.addConstraint("workouts", "chk_workouts_time_cap_positive", {
    check: "time_cap_seconds > 0",
  });
  pgm.addConstraint("workouts", "chk_workouts_total_reps_non_negative", {
    check: "total_reps >= 0",
  });
  pgm.addConstraint("workouts", "chk_workouts_notes_length", {
    check: "notes IS NULL OR char_length(notes) <= 500",
  });
  pgm.addConstraint("workouts", "chk_workouts_ended_at_matches_status", {
    check: "(status = 'in_progress') = (ended_at IS NULL)",
  });
  pgm.createIndex("workouts", ["user_id", "started_at"], { name: "idx_workouts_user_started" });
  pgm.createIndex("workouts", "user_id", {
    name: "uq_workouts_one_in_progress_per_user",
    unique: true,
    where: "status = 'in_progress'",
  });

  // ---------- set_events ----------
  pgm.createTable("set_events", {
    id: { type: "uuid", primaryKey: true, default: pgm.func("gen_random_uuid()") },
    workout_id: {
      type: "uuid",
      notNull: true,
      references: "workouts",
      onDelete: "CASCADE",
    },
    movement: { type: "movement", notNull: true },
    reps: { type: "integer", notNull: true },
    is_partial: { type: "boolean", notNull: true, default: false },
    created_at: { type: "timestamptz", notNull: true, default: pgm.func("clock_timestamp()") },
    voided_at: { type: "timestamptz" },
  });
  pgm.addConstraint("set_events", "chk_set_events_reps_positive", { check: "reps > 0" });
  pgm.createIndex("set_events", ["workout_id", "created_at"], {
    name: "idx_set_events_workout_created",
  });

  // ---------- functions & triggers ----------
  pgm.sql(`
    CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS trigger
    LANGUAGE plpgsql AS $$
    BEGIN
      NEW.updated_at := now();
      RETURN NEW;
    END;
    $$;

    CREATE TRIGGER trg_users_updated_at BEFORE UPDATE ON public.users
      FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
    CREATE TRIGGER trg_workouts_updated_at BEFORE UPDATE ON public.workouts
      FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

    -- Set size per movement. Mirrors ROUND in src/lib/cindy.ts.
    CREATE OR REPLACE FUNCTION public.cindy_set_size(m public.movement) RETURNS integer
    LANGUAGE sql IMMUTABLE AS $$
      SELECT CASE m WHEN 'pull_up' THEN 5 WHEN 'push_up' THEN 10 WHEN 'squat' THEN 15 END;
    $$;

    -- Movement expected next given total reps. 0-4 pull-ups, 5-14 push-ups, 15-29 squats.
    CREATE OR REPLACE FUNCTION public.cindy_expected_movement(total integer) RETURNS public.movement
    LANGUAGE sql IMMUTABLE AS $$
      SELECT CASE
        WHEN total % 30 < 5 THEN 'pull_up'::public.movement
        WHEN total % 30 < 15 THEN 'push_up'::public.movement
        ELSE 'squat'::public.movement
      END;
    $$;

    -- Rejects out-of-order sets, wrong rep counts, sets after a partial,
    -- sets on closed workouts, and full sets after the time cap (+15s grace).
    CREATE OR REPLACE FUNCTION public.check_set_order() RETURNS trigger
    LANGUAGE plpgsql AS $$
    DECLARE
      w public.workouts%ROWTYPE;
      expected public.movement;
      set_size integer;
    BEGIN
      -- Lock the workout so concurrent taps are serialized.
      SELECT * INTO w FROM public.workouts WHERE id = NEW.workout_id FOR UPDATE;
      IF NOT FOUND THEN
        RAISE EXCEPTION 'Workout % not found', NEW.workout_id USING ERRCODE = 'foreign_key_violation';
      END IF;

      IF w.status <> 'in_progress' THEN
        RAISE EXCEPTION 'Workout is not in progress' USING ERRCODE = 'check_violation';
      END IF;

      IF EXISTS (
        SELECT 1 FROM public.set_events
        WHERE workout_id = NEW.workout_id AND is_partial AND voided_at IS NULL
      ) THEN
        RAISE EXCEPTION 'No sets can be logged after a partial set' USING ERRCODE = 'check_violation';
      END IF;

      expected := public.cindy_expected_movement(w.total_reps);
      IF NEW.movement <> expected THEN
        RAISE EXCEPTION 'Out of order: expected %, got %', expected, NEW.movement
          USING ERRCODE = 'check_violation';
      END IF;

      set_size := public.cindy_set_size(NEW.movement);
      IF NEW.is_partial THEN
        IF NEW.reps <= 0 OR NEW.reps >= set_size THEN
          RAISE EXCEPTION 'Partial reps must be between 1 and %', set_size - 1
            USING ERRCODE = 'check_violation';
        END IF;
      ELSE
        IF NEW.reps <> set_size THEN
          RAISE EXCEPTION 'A full % set is % reps', NEW.movement, set_size
            USING ERRCODE = 'check_violation';
        END IF;
        IF clock_timestamp() > w.started_at + make_interval(secs => w.time_cap_seconds + 15) THEN
          RAISE EXCEPTION 'Time cap reached' USING ERRCODE = 'check_violation';
        END IF;
      END IF;

      RETURN NEW;
    END;
    $$;

    CREATE TRIGGER trg_check_set_order BEFORE INSERT ON public.set_events
      FOR EACH ROW EXECUTE FUNCTION public.check_set_order();

    -- Rows are immutable except for voiding (null -> timestamp, once).
    CREATE OR REPLACE FUNCTION public.guard_set_event_update() RETURNS trigger
    LANGUAGE plpgsql AS $$
    BEGIN
      IF NEW.workout_id <> OLD.workout_id OR NEW.movement <> OLD.movement
         OR NEW.reps <> OLD.reps OR NEW.is_partial <> OLD.is_partial
         OR NEW.created_at <> OLD.created_at THEN
        RAISE EXCEPTION 'set_events rows are immutable; void instead' USING ERRCODE = 'check_violation';
      END IF;
      IF OLD.voided_at IS NOT NULL AND NEW.voided_at IS DISTINCT FROM OLD.voided_at THEN
        RAISE EXCEPTION 'A voided set cannot be restored' USING ERRCODE = 'check_violation';
      END IF;
      IF OLD.voided_at IS NULL AND NEW.voided_at IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM public.workouts WHERE id = NEW.workout_id AND status = 'in_progress'
      ) THEN
        RAISE EXCEPTION 'Sets can only be undone while the workout is in progress'
          USING ERRCODE = 'check_violation';
      END IF;
      RETURN NEW;
    END;
    $$;

    CREATE TRIGGER trg_guard_set_event_update BEFORE UPDATE ON public.set_events
      FOR EACH ROW EXECUTE FUNCTION public.guard_set_event_update();

    -- Keeps workouts.total_reps equal to the sum of non-voided set reps.
    CREATE OR REPLACE FUNCTION public.sync_total_reps() RETURNS trigger
    LANGUAGE plpgsql AS $$
    BEGIN
      UPDATE public.workouts
      SET total_reps = COALESCE((
        SELECT sum(reps) FROM public.set_events
        WHERE workout_id = NEW.workout_id AND voided_at IS NULL
      ), 0)
      WHERE id = NEW.workout_id;
      RETURN NULL;
    END;
    $$;

    CREATE TRIGGER trg_sync_total_reps AFTER INSERT OR UPDATE OF voided_at ON public.set_events
      FOR EACH ROW EXECUTE FUNCTION public.sync_total_reps();

    -- Mirror auth.users into public.users.
    CREATE OR REPLACE FUNCTION public.handle_new_auth_user() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
    BEGIN
      INSERT INTO public.users (id, display_name)
      VALUES (NEW.id, NULLIF(trim(NEW.raw_user_meta_data ->> 'display_name'), ''))
      ON CONFLICT (id) DO NOTHING;
      RETURN NEW;
    END;
    $$;

    CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
      FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();
  `);

  // ---------- RLS (second line of defence; the app scopes by user_id too) ----------
  pgm.sql(`
    ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
    ALTER TABLE public.workouts ENABLE ROW LEVEL SECURITY;
    ALTER TABLE public.set_events ENABLE ROW LEVEL SECURITY;

    CREATE POLICY users_select_own ON public.users
      FOR SELECT TO authenticated USING (id = auth.uid());
    CREATE POLICY users_update_own ON public.users
      FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

    CREATE POLICY workouts_all_own ON public.workouts
      FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

    CREATE POLICY set_events_all_own ON public.set_events
      FOR ALL TO authenticated
      USING (EXISTS (SELECT 1 FROM public.workouts w WHERE w.id = workout_id AND w.user_id = auth.uid()))
      WITH CHECK (EXISTS (SELECT 1 FROM public.workouts w WHERE w.id = workout_id AND w.user_id = auth.uid()));
  `);
};

/** @param {import('node-pg-migrate').MigrationBuilder} pgm */
exports.down = (pgm) => {
  pgm.sql(`
    DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
    DROP FUNCTION IF EXISTS public.handle_new_auth_user();
  `);
  pgm.dropTable("set_events");
  pgm.dropTable("workouts");
  pgm.dropTable("users");
  pgm.sql(`
    DROP FUNCTION IF EXISTS public.sync_total_reps();
    DROP FUNCTION IF EXISTS public.guard_set_event_update();
    DROP FUNCTION IF EXISTS public.check_set_order();
    DROP FUNCTION IF EXISTS public.cindy_expected_movement(integer);
    DROP FUNCTION IF EXISTS public.cindy_set_size(public.movement);
    DROP FUNCTION IF EXISTS public.set_updated_at();
  `);
  pgm.dropType("movement");
  pgm.dropType("workout_scaling");
  pgm.dropType("workout_status");
};
