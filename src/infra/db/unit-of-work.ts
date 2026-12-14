import type { UnitOfWork } from "../../shared/index.js";
import type { Database, DbExecutor } from "./client.js";

export class DrizzleUnitOfWork<Ctx> implements UnitOfWork<Ctx> {
  constructor(
    private readonly db: Database,
    private readonly buildCtx: (executor: DbExecutor) => Ctx,
  ) {}

  run<T>(fn: (ctx: Ctx) => Promise<T>): Promise<T> {
    return this.db.transaction((tx) => fn(this.buildCtx(tx)));
  }
}
