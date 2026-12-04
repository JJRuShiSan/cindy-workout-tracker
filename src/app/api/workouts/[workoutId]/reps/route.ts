import { getApiUser } from "@/lib/supabase/session";
import { apiSuccess, handleApiError, invalidInput, readJson, unauthorized } from "@/lib/api/response";
import { logReps, voidRep } from "@/services/rep-event.service";
import { logRepsSchema, voidRepSchema } from "@/validators/rep-event.validator";
import { workoutIdSchema } from "@/validators/workout.validator";

type Context = { params: Promise<{ workoutId: string }> };

/** POST /api/workouts/[id]/reps { reps: [...] } : logs reps, idempotent by clientEventId. */
export async function POST(request: Request, { params }: Context) {
  try {
    const user = await getApiUser();
    if (!user) return unauthorized();

    const id = workoutIdSchema.safeParse((await params).workoutId);
    if (!id.success) return invalidInput(id.error, "Not a valid workout id.");

    const json = await readJson(request);
    if (!json.ok) return json.response;

    const body = logRepsSchema.safeParse(json.body);
    if (!body.success) return invalidInput(body.error);

    return apiSuccess(await logReps(user.id, id.data, body.data));
  } catch (error) {
    return handleApiError(error);
  }
}

/** PATCH /api/workouts/[id]/reps { clientEventId, reason } : voids one rep. */
export async function PATCH(request: Request, { params }: Context) {
  try {
    const user = await getApiUser();
    if (!user) return unauthorized();

    const id = workoutIdSchema.safeParse((await params).workoutId);
    if (!id.success) return invalidInput(id.error, "Not a valid workout id.");

    const json = await readJson(request);
    if (!json.ok) return json.response;

    const body = voidRepSchema.safeParse(json.body);
    if (!body.success) return invalidInput(body.error);

    return apiSuccess(await voidRep(user.id, id.data, body.data));
  } catch (error) {
    return handleApiError(error);
  }
}
