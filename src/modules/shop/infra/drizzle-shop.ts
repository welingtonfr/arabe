import { and, eq, gt, lte, sql } from "drizzle-orm";
import type { DbExecutor } from "../../../infra/db/client.js";
import { temporaryRoleGrants } from "../../../infra/db/schema.js";
import type { MemberId } from "../../../shared/index.js";
import type { RoleGrantRecord, TemporaryRoleRepository } from "../application/ports.js";

const toRecord = (row: typeof temporaryRoleGrants.$inferSelect): RoleGrantRecord => ({
  memberId: row.memberId as MemberId,
  roleId: row.roleId,
  expiresAt: row.expiresAt,
});

export class DrizzleTemporaryRoleRepository implements TemporaryRoleRepository {
  constructor(private readonly db: DbExecutor) {}

  async extend(memberId: MemberId, roleId: string, now: Date, durationMs: number): Promise<Date> {
    const freshExpiry = new Date(now.getTime() + durationMs);
    const [row] = await this.db
      .insert(temporaryRoleGrants)
      .values({ memberId, roleId, expiresAt: freshExpiry })
      .onConflictDoUpdate({
        target: [temporaryRoleGrants.memberId, temporaryRoleGrants.roleId],
        set: {
          expiresAt: sql`greatest(${temporaryRoleGrants.expiresAt}, ${now.toISOString()}::timestamptz) + (${durationMs} * interval '1 millisecond')`,
        },
      })
      .returning({ expiresAt: temporaryRoleGrants.expiresAt });
    return (row as { expiresAt: Date }).expiresAt;
  }

  async listExpired(now: Date): Promise<RoleGrantRecord[]> {
    const rows = await this.db.select().from(temporaryRoleGrants).where(lte(temporaryRoleGrants.expiresAt, now));
    return rows.map(toRecord);
  }

  async listActive(now: Date): Promise<RoleGrantRecord[]> {
    const rows = await this.db.select().from(temporaryRoleGrants).where(gt(temporaryRoleGrants.expiresAt, now));
    return rows.map(toRecord);
  }

  async remove(memberId: MemberId, roleId: string): Promise<void> {
    await this.db
      .delete(temporaryRoleGrants)
      .where(and(eq(temporaryRoleGrants.memberId, memberId), eq(temporaryRoleGrants.roleId, roleId)));
  }
}
