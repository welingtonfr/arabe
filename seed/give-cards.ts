import { drawCards } from "../src/modules/album/index.js";
import { connect } from "../src/infra/db/client.js";
import { buildTradeCtx } from "../src/infra/db/contexts.js";
import { DrizzleUnitOfWork } from "../src/infra/db/unit-of-work.js";
import { addCardsToCollection, evaluateMilestones } from "../src/modules/album/index.js";
import { MemberId, mathRandom } from "../src/shared/index.js";

const [memberArg, countArg] = process.argv.slice(2);
const databaseUrl = process.env.DATABASE_URL;
if (!memberArg || !databaseUrl) throw new Error("uso: pnpm db:give-cards <discordUserId> [quantidade] (requer DATABASE_URL)");

const memberId = MemberId(memberArg);
const count = Number(countArg ?? 6);
const { db, close } = connect(databaseUrl);
const uow = new DrizzleUnitOfWork(db, buildTradeCtx);

const drawn = await uow.run(async (ctx) => {
  const cards = await ctx.catalog.listCards();
  const booster = await ctx.catalog.getBooster("booster-natal-26");
  if (!booster) throw new Error("rode pnpm db:seed antes");
  const picked = drawCards(cards, booster.rarityWeights, count, mathRandom);
  await addCardsToCollection(ctx, memberId, picked.map((c) => c.id));
  await evaluateMilestones(ctx, memberId, picked.map((c) => c.id), new Date());
  return picked;
});

console.log(`${drawn.length} cartas para ${memberId}:`);
for (const card of drawn) console.log(`  #${String(card.number).padStart(2, "0")} ${card.name} (${card.rarity})`);
await close();
