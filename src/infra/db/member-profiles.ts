import type { Database } from "./client.js";
import { memberProfiles } from "./schema.js";

export interface MemberProfile {
  memberId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
}

export async function upsertMemberProfile(db: Database, profile: MemberProfile, now: Date): Promise<void> {
  const values = { ...profile, updatedAt: now };
  await db
    .insert(memberProfiles)
    .values(values)
    .onConflictDoUpdate({ target: memberProfiles.memberId, set: values });
}
