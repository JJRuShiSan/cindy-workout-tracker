import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { notFound } from "@/lib/api/errors";
import type { User } from "@/types/db";
import type { UserDto } from "@/types/api";
import type { UpdateMeInput } from "@/validators/user.validator";

/** The signed-in account. The email lives in Supabase Auth, so the caller passes it in. */
export interface AccountRef {
  id: string;
  email: string | null;
}

const toUserDto = (u: User, email: string | null): UserDto => ({
  id: u.id,
  email,
  displayName: u.displayName,
  createdAt: u.createdAt.toISOString(),
});

/** Rows are created by the sign-up trigger, so a missing one is a 404, never created here. */
export async function getUserProfile(account: AccountRef): Promise<UserDto> {
  const [row] = await db().select().from(users).where(eq(users.id, account.id));
  if (!row) throw notFound("Profile");
  return toUserDto(row, account.email);
}

export async function updateUserProfile(account: AccountRef, input: UpdateMeInput): Promise<UserDto> {
  const [row] = await db()
    .update(users)
    .set({ displayName: input.displayName })
    .where(eq(users.id, account.id))
    .returning();
  if (!row) throw notFound("Profile");
  return toUserDto(row, account.email);
}
