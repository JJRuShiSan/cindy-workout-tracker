import { requireUser } from "@/lib/api/auth";
import { readJson } from "@/lib/api/request";
import { apiSuccess, apiValidationError, handleApiError } from "@/lib/api/response";
import { abandonWorkout, finishWorkout, getWorkoutDetail } from "@/services/workout.service";
import { updateWorkoutSchema, workoutIdSchema } from "@/validators/workout.validator";

type Context = { params: Promise<{ workoutId: string }> };

export async function GET(_request: Request, { params }: Context) {
  try {
    const user = await requireUser();
    const id = workoutIdSchema.safeParse((await params).workoutId);
    if (!id.success) return apiValidationError(id.error);
    return apiSuccess(await getWorkoutDetail(user.id, id.data));
  } catch (error) {
    return handleApiError(error);
  }
}

/** { action: "finish", partialReps } | { action: "abandon" } */
export async function PATCH(request: Request, { params }: Context) {
  try {
    const user = await requireUser();
    const id = workoutIdSchema.safeParse((await params).workoutId);
    if (!id.success) return apiValidationError(id.error);
    const body = updateWorkoutSchema.safeParse(await readJson(request));
    if (!body.success) return apiValidationError(body.error);

    const result =
      body.data.action === "finish"
        ? await finishWorkout(user.id, id.data, body.data.partialReps)
        : await abandonWorkout(user.id, id.data);
    return apiSuccess(result);
  } catch (error) {
    return handleApiError(error);
  }
}
