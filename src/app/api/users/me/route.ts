import { getApiUser } from "@/lib/supabase/session";
import { apiSuccess, handleApiError, invalidInput, readJson, unauthorized } from "@/lib/api/response";
import { getUserProfile, updateUserProfile } from "@/services/user.service";
import { updateMeSchema } from "@/validators/user.validator";

/** GET /api/users/me : the signed-in user's profile. */
export async function GET() {
  try {
    const user = await getApiUser();
    if (!user) return unauthorized();

    return apiSuccess(await getUserProfile(user));
  } catch (error) {
    return handleApiError(error);
  }
}

/** PATCH /api/users/me { displayName } */
export async function PATCH(request: Request) {
  try {
    const user = await getApiUser();
    if (!user) return unauthorized();

    const json = await readJson(request);
    if (!json.ok) return json.response;

    const body = updateMeSchema.safeParse(json.body);
    if (!body.success) return invalidInput(body.error);

    return apiSuccess(await updateUserProfile(user, body.data));
  } catch (error) {
    return handleApiError(error);
  }
}
