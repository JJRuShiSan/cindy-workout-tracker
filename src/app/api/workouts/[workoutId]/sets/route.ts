import { requireUser } from "@/lib/api/auth";
import { readJson } from "@/lib/api/request";
import { apiSuccess, apiValidationError, handleApiError } from "@/lib/api/response";
import { logSet, undoLastSet } from "@/services/set-event.service";
import { logSetSchema, undoSetSchema } from "@/validators/set-event.validator";
import { workoutIdSchema } from "@/validators/workout.validator";

type Context = { params: Promise<{ workoutId: string }> };

/** Log one full set. */
export async function POST(request: Request, { params }: Context) {
  try {
    const user = await requireUser();
    const id = workoutIdSchema.safeParse((await params).workoutId);
    if (!id.success) return apiValidationError(id.error);
    const body = logSetSchema.safeParse(await readJson(request));
    if (!body.success) return apiValidationError(body.error);
    return apiSuccess(await logSet(user.id, id.data, body.data), 201);
  } catch (error) {
    return handleApiError(error);
  }
}

/** Undo: void the most recent set. */
export async function PATCH(request: Request, { params }: Context) {
  try {
    const user = await requireUser();
    const id = workoutIdSchema.safeParse((await params).workoutId);
    if (!id.success) return apiValidationError(id.error);
    const body = undoSetSchema.safeParse(await readJson(request));
    if (!body.success) return apiValidationError(body.error);
    return apiSuccess(await undoLastSet(user.id, id.data, body.data));
  } catch (error) {
    return handleApiError(error);
  }
}
