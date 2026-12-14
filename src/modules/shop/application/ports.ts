import type { MemberId } from "../../../shared/index.js";
import type { AlbumCtx } from "../../album/index.js";
import type { EconomyCtx } from "../../economy/index.js";

export interface RoleGrantRecord {
  memberId: MemberId;
  roleId: string;
  expiresAt: Date;
}

export interface TemporaryRoleRepository {
  extend(memberId: MemberId, roleId: string, now: Date, durationMs: number): Promise<Date>;
  listExpired(now: Date): Promise<RoleGrantRecord[]>;
  listActive(now: Date): Promise<RoleGrantRecord[]>;
  remove(memberId: MemberId, roleId: string): Promise<void>;
}

export interface RoleGranter {
  grant(memberId: MemberId, roleId: string): Promise<void>;
  revoke(memberId: MemberId, roleId: string): Promise<void>;
}

export interface ShopCtx extends EconomyCtx, AlbumCtx {
  roleGrants: TemporaryRoleRepository;
}
