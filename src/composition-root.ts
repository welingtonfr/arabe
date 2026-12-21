import { existsSync } from "node:fs";
import path from "node:path";
import { Client, Events, GatewayIntentBits } from "discord.js";
import { allFeatures } from "./adapters/discord/features/index.js";
import { createRouter } from "./adapters/discord/router.js";
import type { DiscordDeps } from "./adapters/discord/deps.js";
import { DiscordRoleGranter, DiscordStaffNotifier } from "./adapters/discord/gateways.js";
import { gameConfig } from "./config/game-config.js";
import type { Env } from "./config/env.js";
import { connect } from "./infra/db/client.js";
import { upsertMemberProfile } from "./infra/db/member-profiles.js";
import { buildAlbumCtx, buildEconomyCtx, buildShopCtx, buildTradeCtx } from "./infra/db/contexts.js";
import { DrizzleUnitOfWork } from "./infra/db/unit-of-work.js";
import {
  AcceptTrade,
  CoinsRewardHandler,
  DeclineTrade,
  ExpireTrades,
  GetAlbumView,
  GetInventory,
  ProposeTrade,
  RewardRegistry,
  AnswerSignatureRequest,
  RemoveSignature,
  RequestMemberSignature,
  SignAlbumAsStaff,
  noRewardHandler,
  type AlbumMilestoneReached,
} from "./modules/album/index.js";
import { SharpAlbumRenderer } from "./modules/album/infra/sharp-album-renderer.js";
import { EarnFromMessage, GetBalance, GrantCoins } from "./modules/economy/index.js";
import { ExpireRoles, Purchase, ReconcileRoles, type ShopItem } from "./modules/shop/index.js";
import { InMemoryEventBus, MemberId, mathRandom, systemClock, uuidGenerator } from "./shared/index.js";

const MAINTENANCE_INTERVAL_MS = 60_000;

export async function startBot(env: Env): Promise<() => Promise<void>> {
  const { db, close } = connect(env.DATABASE_URL);
  const assetsRoot = path.resolve("assets");
  const clock = systemClock;
  const bus = new InMemoryEventBus();

  const economyUow = new DrizzleUnitOfWork(db, buildEconomyCtx);
  const albumUow = new DrizzleUnitOfWork(db, buildAlbumCtx);
  const tradeUow = new DrizzleUnitOfWork(db, buildTradeCtx);
  const shopUow = new DrizzleUnitOfWork(db, buildShopCtx);

  const client = new Client({
    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent],
  });
  const roleGranter = new DiscordRoleGranter(client, env.GUILD_ID);
  const staffNotifier = new DiscordStaffNotifier(client, env.STAFF_CHANNEL_ID);

  const items: ShopItem[] = [
    { id: "booster-natal-26", kind: "booster", name: "Booster Pack", price: gameConfig.shop.boosterPrice, boosterId: "booster-natal-26" },
    {
      id: "xp-boost",
      kind: "xp-role",
      name: "Boost de XP",
      price: gameConfig.shop.xpRolePrice,
      roleId: env.XP_BOOST_ROLE_ID ?? null,
      durationMs: gameConfig.shop.xpRoleDurationMs,
    },
  ];

  const rewards = new RewardRegistry().register(noRewardHandler).register(new CoinsRewardHandler(economyUow, clock));
  bus.subscribe<AlbumMilestoneReached>("album.milestone-reached", (event) => rewards.apply(event));
  bus.subscribe<AlbumMilestoneReached>("album.milestone-reached", (event) => staffNotifier.notifyMilestone(event));

  const expireTrades = new ExpireTrades(tradeUow, clock);
  const expireRoles = new ExpireRoles(shopUow, clock, roleGranter);
  const reconcileRoles = new ReconcileRoles(shopUow, clock, roleGranter);

  const deps: DiscordDeps = {
    assetsRoot,
    earn: new EarnFromMessage(economyUow, clock, gameConfig.economy),
    balance: new GetBalance(economyUow),
    grantCoins: new GrantCoins(economyUow, clock),
    inventory: new GetInventory(albumUow),
    albumView: new GetAlbumView(albumUow, new SharpAlbumRenderer(assetsRoot)),
    purchase: new Purchase(shopUow, clock, mathRandom, bus, roleGranter, items),
    propose: new ProposeTrade(tradeUow, clock, uuidGenerator, gameConfig.trade),
    accept: new AcceptTrade(tradeUow, clock, bus),
    decline: new DeclineTrade(tradeUow),
    signAsStaff: new SignAlbumAsStaff(albumUow, clock, uuidGenerator, (staffId) =>
      existsSync(path.join(assetsRoot, "assinaturas", `${staffId}.png`)),
    ),
    requestSignature: new RequestMemberSignature(albumUow, clock, uuidGenerator),
    answerSignature: new AnswerSignatureRequest(albumUow, clock),
    removeSignature: new RemoveSignature(albumUow),
    listCards: () => albumUow.run((ctx) => ctx.catalog.listCards()),
    getCollection: (memberId) => albumUow.run((ctx) => ctx.collections.get(MemberId(memberId))),
    webBaseUrl: env.WEB_BASE_URL,
    saveProfile: (profile) => upsertMemberProfile(db, profile, clock.now()),
    defaultAlbumId: () =>
      albumUow.run(async (ctx) => {
        const [first] = await ctx.catalog.listAlbums();
        if (!first) throw new Error("nenhum álbum cadastrado; rode pnpm db:seed");
        return first.id;
      }),
  };

  const router = createRouter(allFeatures(deps));
  client.on(Events.InteractionCreate, router.handle);
  client.on(Events.MessageCreate, (message) => {
    if (message.author.bot || !message.inGuild()) return;
    deps.earn.run({ memberId: MemberId(message.author.id), text: message.content }).catch((error) => console.error("earn falhou", error));
  });

  let timer: NodeJS.Timeout | undefined;
  client.once(Events.ClientReady, async (ready) => {
    const guild = await ready.guilds.fetch(env.GUILD_ID);
    await guild.commands.set(router.commandDefinitions);
    await reconcileRoles.run();
    const maintenance = () =>
      Promise.all([expireTrades.run(), expireRoles.run()]).catch((error) => console.error("manutenção falhou", error));
    timer = setInterval(maintenance, MAINTENANCE_INTERVAL_MS);
    console.log(`bot online como ${ready.user.tag}`);
  });

  await client.login(env.DISCORD_TOKEN);

  return async () => {
    if (timer) clearInterval(timer);
    await client.destroy();
    await close();
  };
}
