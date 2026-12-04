import { getApiUser } from "@/lib/supabase/session";
import { apiSuccess, handleApiError, unauthorized } from "@/lib/api/response";
import { getWorkoutStats } from "@/services/workout.service";

/** GET /api/workouts/stats : PRs (rx / scaled) and the trend. */
export async function GET() {
  try {
    const user = await getApiUser();
    if (!user) return unauthorized();

    return apiSuccess(await getWorkoutStats(user.id));
  } catch (error) {
    return handleApiError(error);
  }
}
