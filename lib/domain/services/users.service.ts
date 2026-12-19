import { getUsers as getUsersUseCase } from "../usecases/users/get_users.usecase";
import { getUsersByRole as getUsersByRoleUseCase } from "../usecases/users/get_users_by_role.usecase";
import { deleteUser as deleteUserUseCase } from "../usecases/users/delete_user.usecase";
import { getProfile as getProfileUseCase } from "../usecases/users/get_profile.usecase";
import {
  USER_ROLE,
  type DeleteUserInput,
  type UserProfile,
  type UserResult,
  type UserSelect,
} from "@/lib/entities/users.type";

export async function getUsers(): Promise<UserSelect[]> {
  return getUsersUseCase();
}

export async function getUsersWithUserRole(): Promise<UserSelect[]> {
  return getUsersByRoleUseCase(USER_ROLE.USER);
}

export async function deleteUser(input: DeleteUserInput): Promise<UserResult> {
  return deleteUserUseCase(input);
}


/** A profile as `viewerId` sees it. Ids are 36 chars at most (Better Auth / UUIDs). */
export async function getProfile(userId: string, viewerId: string): Promise<UserResult<UserProfile>> {
  if (typeof userId !== "string" || userId.length === 0 || userId.length > 36) {
    return { ok: false, error: "Profile not found." };
  }
  const profile = await getProfileUseCase(userId, viewerId);
  return profile ? { ok: true, data: profile } : { ok: false, error: "Profile not found." };
}
