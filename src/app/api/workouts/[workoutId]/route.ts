import { getApiUser } from "@/lib/supabase/session";
import { apiSuccess, handleApiError, invalidInput, readJson, unauthorized } from "@/lib/api/response";
import { changeWorkoutStatus, getWorkoutDetail } from "@/services/workout.service";
import { updateWorkoutSchema, workoutIdSchema } from "@/validators/workout.validator";

type Context = { params: Promise<{ workoutId: string }> };

/** GET /api/workouts/[id] : the workout with every rep. */
export async function GET(_request: Request, { params }: Context) {
  try {
    const user = await getApiUser();
    if (!user) return unauthorized();

    const id = workoutIdSchema.safeParse((await params).workoutId);
    if (!id.success) return invalidInput(id.error, "Not a valid workout id.");

    return apiSuccess(await getWorkoutDetail(user.id, id.data));
  } catch (error) {
    return handleApiError(error);
  }
}

/** PATCH /api/workouts/[id] { action: start | finish | abandon } */
export async function PATCH(request: Request, { params }: Context) {
  try {
    const user = await getApiUser();
    if (!user) return unauthorized();

    const id = workoutIdSchema.safeParse((await params).workoutId);
    if (!id.success) return invalidInput(id.error, "Not a valid workout id.");

    const json = await readJson(request);
    if (!json.ok) return json.response;

    const body = updateWorkoutSchema.safeParse(json.body);
    if (!body.success) return invalidInput(body.error);

    return apiSuccess(await changeWorkoutStatus(user.id, id.data, body.data.action));
  } catch (error) {
    return handleApiError(error);
  }
}
