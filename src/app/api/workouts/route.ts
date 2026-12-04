import { getApiUser } from "@/lib/supabase/session";
import { apiSuccess, handleApiError, invalidInput, readJson, unauthorized } from "@/lib/api/response";
import { createWorkout, listWorkouts } from "@/services/workout.service";
import { createWorkoutSchema, listWorkoutsQuerySchema } from "@/validators/workout.validator";

/** GET /api/workouts?status=&limit= : the user's workouts, newest first. */
export async function GET(request: Request) {
  try {
    const user = await getApiUser();
    if (!user) return unauthorized();

    const params = Object.fromEntries(new URL(request.url).searchParams);
    const parsed = listWorkoutsQuerySchema.safeParse(params);
    if (!parsed.success) return invalidInput(parsed.error);

    return apiSuccess(await listWorkouts(user.id, parsed.data));
  } catch (error) {
    return handleApiError(error);
  }
}

/** POST /api/workouts { scaling, notes } : creates a workout in `setup`. */
export async function POST(request: Request) {
  try {
    const user = await getApiUser();
    if (!user) return unauthorized();

    const json = await readJson(request);
    if (!json.ok) return json.response;

    const parsed = createWorkoutSchema.safeParse(json.body ?? {});
    if (!parsed.success) return invalidInput(parsed.error);

    return apiSuccess(await createWorkout(user.id, parsed.data), 201);
  } catch (error) {
    return handleApiError(error);
  }
}
