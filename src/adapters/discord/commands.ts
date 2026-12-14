import {
  ActionRowBuilder,
  AttachmentBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionFlagsBits,
  SlashCommandBuilder,
  type AutocompleteInteraction,
  type ButtonInteraction,
  type ChatInputCommandInteraction,
  type Interaction,
  type InteractionReplyOptions,
} from "discord.js";
import { duplicatesOf } from "../../modules/album/index.js";
import { MemberId } from "../../shared/index.js";
import type { DiscordDeps } from "./deps.js";
import { errorMessage } from "./messages.js";
import { balanceEmbed, cardEmbeds, cardLabel, inventoryEmbed, money, shopEmbed, tradeEmbed } from "./presenters.js";

export const commandDefinitions = [
  new SlashCommandBuilder().setName("saldo").setDescription("Mostra seus Floquinhos"),
  new SlashCommandBuilder().setName("loja").setDescription("Abre a Loja do Fred"),
  new SlashCommandBuilder().setName("inventario").setDescription("Lista suas cartas e repetidas"),
  new SlashCommandBuilder()
    .setName("album")
    .setDescription("Mostra seu álbum")
    .addIntegerOption((o) => o.setName("pagina").setDescription("Página do álbum").setMinValue(1)),
  new SlashCommandBuilder()
    .setName("trocar")
    .setDescription("Propõe uma troca de cartas repetidas")
    .addUserOption((o) => o.setName("usuario").setDescription("Com quem trocar").setRequired(true))
    .addStringOption((o) => o.setName("minha-carta").setDescription("Carta repetida que você oferece").setRequired(true).setAutocomplete(true))
    .addStringOption((o) => o.setName("carta-desejada").setDescription("Carta repetida dele que você quer").setRequired(true).setAutocomplete(true)),
  new SlashCommandBuilder()
    .setName("staff")
    .setDescription("Ferramentas da staff")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((s) =>
      s
        .setName("album")
        .setDescription("Vê o álbum de um membro")
        .addUserOption((o) => o.setName("membro").setDescription("Membro").setRequired(true))
        .addIntegerOption((o) => o.setName("pagina").setDescription("Página").setMinValue(1)),
    )
    .addSubcommand((s) =>
      s
        .setName("dar-moedas")
        .setDescription("Dá Floquinhos a um membro")
        .addUserOption((o) => o.setName("membro").setDescription("Membro").setRequired(true))
        .addIntegerOption((o) => o.setName("quantidade").setDescription("Quantidade").setRequired(true).setMinValue(1)),
    ),
].map((c) => c.toJSON());

const SHOP_PREFIX = "shop:buy:";
const TRADE_ACCEPT_PREFIX = "trade:accept:";
const TRADE_DECLINE_PREFIX = "trade:decline:";
const PAGE_PREFIX = "album:page:";

export function createInteractionHandler(deps: DiscordDeps) {
  const albumPayload = async (memberId: string, pageNumber: number, ephemeral: boolean): Promise<InteractionReplyOptions> => {
    const albumId = await deps.defaultAlbumId();
    const view = await deps.albumView.run(MemberId(memberId), albumId, pageNumber);
    const rows =
      view.pageCount > 1
        ? [
            new ActionRowBuilder<ButtonBuilder>().addComponents(
              new ButtonBuilder()
                .setCustomId(`${PAGE_PREFIX}${memberId}:${pageNumber - 1}`)
                .setLabel("◀")
                .setStyle(ButtonStyle.Secondary)
                .setDisabled(pageNumber <= 1),
              new ButtonBuilder()
                .setCustomId(`${PAGE_PREFIX}${memberId}:${pageNumber + 1}`)
                .setLabel("▶")
                .setStyle(ButtonStyle.Secondary)
                .setDisabled(pageNumber >= view.pageCount),
            ),
          ]
        : [];
    return {
      content: `**${view.albumName}** — página ${pageNumber}/${view.pageCount} • ${view.progress.owned}/${view.progress.total} cartas (${view.progress.percent}%) • ${view.progress.duplicates} repetidas`,
      files: [new AttachmentBuilder(view.image, { name: "album.png" })],
      components: rows,
      ...(ephemeral ? { ephemeral: true } : {}),
    };
  };

  const handleCommand = async (i: ChatInputCommandInteraction): Promise<void> => {
    const memberId = MemberId(i.user.id);
    switch (i.commandName) {
      case "saldo":
        await i.reply({ embeds: [balanceEmbed(await deps.balance.run(memberId))], ephemeral: true });
        return;
      case "loja": {
        const buttons = deps.purchase.listItems().map((item) =>
          new ButtonBuilder().setCustomId(`${SHOP_PREFIX}${item.id}`).setLabel(item.name).setStyle(ButtonStyle.Success),
        );
        await i.reply({
          embeds: [shopEmbed(deps.purchase.listItems())],
          files: [new AttachmentBuilder(`${deps.assetsRoot}/natal-26/loja/banner.png`, { name: "banner.png" })],
          components: [new ActionRowBuilder<ButtonBuilder>().addComponents(buttons)],
        });
        return;
      }
      case "inventario": {
        const inventory = await deps.inventory.run(memberId);
        await i.reply({ embeds: inventory.map(inventoryEmbed), ephemeral: true });
        return;
      }
      case "album":
        await i.deferReply();
        await i.editReply(await albumPayload(i.user.id, i.options.getInteger("pagina") ?? 1, false) as never);
        return;
      case "trocar": {
        const target = i.options.getUser("usuario", true);
        const offeredId = i.options.getString("minha-carta", true);
        const requestedId = i.options.getString("carta-desejada", true);
        const trade = await deps.propose.run({
          proposerId: memberId,
          targetId: MemberId(target.id),
          offeredCardId: offeredId,
          requestedCardId: requestedId,
        });
        const cards = await deps.listCards();
        const offered = cards.find((c) => c.id === offeredId);
        const requested = cards.find((c) => c.id === requestedId);
        if (!offered || !requested) return;
        await i.reply({
          content: `<@${target.id}>`,
          embeds: [tradeEmbed(trade, offered, requested)],
          components: [
            new ActionRowBuilder<ButtonBuilder>().addComponents(
              new ButtonBuilder().setCustomId(`${TRADE_ACCEPT_PREFIX}${trade.id}`).setLabel("Aceitar").setStyle(ButtonStyle.Success),
              new ButtonBuilder().setCustomId(`${TRADE_DECLINE_PREFIX}${trade.id}`).setLabel("Recusar").setStyle(ButtonStyle.Danger),
            ),
          ],
        });
        return;
      }
      case "staff": {
        const member = i.options.getUser("membro", true);
        if (i.options.getSubcommand() === "album") {
          await i.deferReply({ ephemeral: true });
          await i.editReply(await albumPayload(member.id, i.options.getInteger("pagina") ?? 1, false) as never);
          return;
        }
        const balance = await deps.grantCoins.run(MemberId(member.id), i.options.getInteger("quantidade", true), i.user.id);
        await i.reply({ content: `Saldo de <@${member.id}> agora: ${money(balance)}`, ephemeral: true });
      }
    }
  };

  const handleButton = async (i: ButtonInteraction): Promise<void> => {
    const memberId = MemberId(i.user.id);
    if (i.customId.startsWith(SHOP_PREFIX)) {
      await i.deferReply({ ephemeral: true });
      const result = await deps.purchase.run(memberId, i.customId.slice(SHOP_PREFIX.length));
      if (result.kind === "booster") {
        const { embeds, files } = cardEmbeds(result.cards, deps.assetsRoot);
        await i.editReply({ content: "Você abriu um booster!", embeds, files });
      } else {
        await i.editReply({ content: `Boost de XP ativo até <t:${Math.floor(result.expiresAt.getTime() / 1000)}:f>.` });
      }
      return;
    }
    if (i.customId.startsWith(TRADE_ACCEPT_PREFIX)) {
      await deps.accept.run(i.customId.slice(TRADE_ACCEPT_PREFIX.length), memberId);
      await i.update({ content: "Troca concluída!", components: [] });
      return;
    }
    if (i.customId.startsWith(TRADE_DECLINE_PREFIX)) {
      const trade = await deps.decline.run(i.customId.slice(TRADE_DECLINE_PREFIX.length), memberId);
      await i.update({ content: trade.status === "declined" ? "Troca recusada." : "Troca cancelada.", components: [] });
      return;
    }
    if (i.customId.startsWith(PAGE_PREFIX)) {
      const [ownerId, page] = i.customId.slice(PAGE_PREFIX.length).split(":");
      await i.deferUpdate();
      await i.editReply((await albumPayload(ownerId as string, Number(page), false)) as never);
    }
  };

  const handleAutocomplete = async (i: AutocompleteInteraction): Promise<void> => {
    const focused = i.options.getFocused(true);
    const forTarget = focused.name === "carta-desejada";
    const ownerId = forTarget ? i.options.get("usuario")?.value : i.user.id;
    if (typeof ownerId !== "string") return i.respond([]);
    const [cards, collection] = await Promise.all([deps.listCards(), deps.getCollection(ownerId)]);
    const query = focused.value.toLowerCase();
    const choices = cards
      .filter((c) => duplicatesOf(collection, c.id) > 0)
      .filter((c) => cardLabel(c).toLowerCase().includes(query))
      .slice(0, 25)
      .map((c) => ({ name: `${cardLabel(c)} (x${duplicatesOf(collection, c.id) + 1})`, value: c.id }));
    await i.respond(choices);
  };

  return async (interaction: Interaction): Promise<void> => {
    try {
      if (interaction.isChatInputCommand()) await handleCommand(interaction);
      else if (interaction.isButton()) await handleButton(interaction);
      else if (interaction.isAutocomplete()) await handleAutocomplete(interaction);
    } catch (error) {
      if (!interaction.isRepliable()) return;
      const content = errorMessage(error);
      if (interaction.deferred || interaction.replied) await interaction.followUp({ content, ephemeral: true }).catch(() => undefined);
      else await interaction.reply({ content, ephemeral: true }).catch(() => undefined);
    }
  };
}
