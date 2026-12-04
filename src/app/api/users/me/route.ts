import { requireUser } from "@/lib/api/auth";
import { readJson } from "@/lib/api/request";
import { apiSuccess, apiValidationError, handleApiError } from "@/lib/api/response";
import { getUserProfile, updateUserProfile } from "@/services/user.service";
import { updateMeSchema } from "@/validators/user.validator";

export async function GET() {
  try {
    const user = await requireUser();
    return apiSuccess(await getUserProfile(user.id, user.email ?? null));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireUser();
    const parsed = updateMeSchema.safeParse(await readJson(request));
    if (!parsed.success) return apiValidationError(parsed.error);
    return apiSuccess(await updateUserProfile(user.id, user.email ?? null, parsed.data));
  } catch (error) {
    return handleApiError(error);
  }
}
