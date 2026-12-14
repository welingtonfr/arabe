import type { Clock, UnitOfWork } from "../../../shared/index.js";
import type { RoleGranter, ShopCtx } from "./ports.js";

export class ExpireRoles {
  constructor(
    private readonly uow: UnitOfWork<ShopCtx>,
    private readonly clock: Clock,
    private readonly roles: RoleGranter,
  ) {}

  async run(): Promise<number> {
    const now = this.clock.now();
    const expired = await this.uow.run((ctx) => ctx.roleGrants.listExpired(now));
    let revoked = 0;
    for (const grant of expired) {
      try {
        await this.roles.revoke(grant.memberId, grant.roleId);
        await this.uow.run((ctx) => ctx.roleGrants.remove(grant.memberId, grant.roleId));
        revoked++;
      } catch (error) {
        console.error("falha ao revogar cargo; tenta de novo no próximo ciclo", error);
      }
    }
    return revoked;
  }
}

export class ReconcileRoles {
  constructor(
    private readonly uow: UnitOfWork<ShopCtx>,
    private readonly clock: Clock,
    private readonly roles: RoleGranter,
  ) {}

  async run(): Promise<void> {
    const active = await this.uow.run((ctx) => ctx.roleGrants.listActive(this.clock.now()));
    for (const grant of active) {
      await this.roles.grant(grant.memberId, grant.roleId).catch((error) => console.error("reconcile falhou", error));
    }
  }
}
