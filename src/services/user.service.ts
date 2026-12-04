import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { notFound } from "@/lib/api/errors";
import type { UserDto } from "@/types/api";
import type { UpdateMeInput } from "@/validators/user.validator";

export async function getUserProfile(userId: string, email: string | null): Promise<UserDto> {
  const [user] = await db().select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) throw notFound("User profile");
  return {
    id: user.id,
    email,
    displayName: user.displayName,
    createdAt: user.createdAt.toISOString(),
  };
}

export async function updateUserProfile(
  userId: string,
  email: string | null,
  input: UpdateMeInput,
): Promise<UserDto> {
  const [user] = await db()
    .update(users)
    .set({ displayName: input.displayName })
    .where(eq(users.id, userId))
    .returning();
  if (!user) throw notFound("User profile");
  return {
    id: user.id,
    email,
    displayName: user.displayName,
    createdAt: user.createdAt.toISOString(),
  };
}
