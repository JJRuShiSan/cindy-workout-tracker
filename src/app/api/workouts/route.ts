import { requireUser } from "@/lib/api/auth";
import { readJson } from "@/lib/api/request";
import { apiSuccess, apiValidationError, handleApiError } from "@/lib/api/response";
import { listWorkouts, startWorkout } from "@/services/workout.service";
import { startWorkoutSchema } from "@/validators/workout.validator";

export async function GET() {
  try {
    const user = await requireUser();
    return apiSuccess(await listWorkouts(user.id));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const parsed = startWorkoutSchema.safeParse(await readJson(request));
    if (!parsed.success) return apiValidationError(parsed.error);
    return apiSuccess(await startWorkout(user.id, parsed.data), 201);
  } catch (error) {
    return handleApiError(error);
  }
}
