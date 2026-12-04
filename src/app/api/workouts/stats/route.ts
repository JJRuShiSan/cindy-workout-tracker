import { requireUser } from "@/lib/api/auth";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { getWorkoutStats } from "@/services/workout.service";

export async function GET() {
  try {
    const user = await requireUser();
    return apiSuccess(await getWorkoutStats(user.id));
  } catch (error) {
    return handleApiError(error);
  }
}
