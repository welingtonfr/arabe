import { ActionRowBuilder, ButtonBuilder, ButtonStyle, SlashCommandBuilder, type AutocompleteInteraction } from "discord.js";
import { duplicatesOf } from "../../../../../modules/album/index.js";
import { MemberId } from "../../../../../shared/index.js";
import type { DiscordDeps } from "../../../deps.js";
import { cardLabel, tradeEmbed } from "../../../presenters.js";
import { buttonId, type Feature } from "../../../router.js";

const ACCEPT_ROUTE = "trade:accept";
const DECLINE_ROUTE = "trade:decline";
const AUTOCOMPLETE_LIMIT = 25;

type TradeDeps = Pick<DiscordDeps, "propose" | "accept" | "decline" | "listCards" | "getCollection">;

const definition = new SlashCommandBuilder()
  .setName("trocar")
  .setDescription("Propõe uma troca de cartas repetidas")
  .addUserOption((o) => o.setName("usuario").setDescription("Com quem trocar").setRequired(true))
  .addStringOption((o) =>
    o.setName("minha-carta").setDescription("Carta repetida que você oferece").setRequired(true).setAutocomplete(true),
  )
  .addStringOption((o) =>
    o.setName("carta-desejada").setDescription("Carta repetida dele que você quer").setRequired(true).setAutocomplete(true),
  )
  .toJSON();

const tradeButtons = (tradeId: string) =>
  new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId(buttonId(ACCEPT_ROUTE, tradeId)).setLabel("Aceitar").setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId(buttonId(DECLINE_ROUTE, tradeId)).setLabel("Recusar").setStyle(ButtonStyle.Danger),
  );

export const tradeFeature = (deps: TradeDeps): Feature => {
  const autocomplete = async (interaction: AutocompleteInteraction): Promise<void> => {
    const focused = interaction.options.getFocused(true);
    const ownerId = focused.name === "carta-desejada" ? interaction.options.get("usuario")?.value : interaction.user.id;
    if (typeof ownerId !== "string") return interaction.respond([]);
    const [cards, collection] = await Promise.all([deps.listCards(), deps.getCollection(ownerId)]);
    const query = focused.value.toLowerCase();
    const choices = cards
      .filter((card) => duplicatesOf(collection, card.id) > 0)
      .filter((card) => cardLabel(card).toLowerCase().includes(query))
      .slice(0, AUTOCOMPLETE_LIMIT)
      .map((card) => ({ name: `${cardLabel(card)} (x${duplicatesOf(collection, card.id) + 1})`, value: card.id }));
    await interaction.respond(choices);
  };

  return {
    commands: [
      {
        name: "trocar",
        definition,
        autocomplete,
        execute: async (interaction) => {
          const target = interaction.options.getUser("usuario", true);
          const offeredId = interaction.options.getString("minha-carta", true);
          const requestedId = interaction.options.getString("carta-desejada", true);
          const trade = await deps.propose.run({
            proposerId: MemberId(interaction.user.id),
            targetId: MemberId(target.id),
            offeredCardId: offeredId,
            requestedCardId: requestedId,
          });
          const cards = await deps.listCards();
          const offered = cards.find((c) => c.id === offeredId);
          const requested = cards.find((c) => c.id === requestedId);
          if (!offered || !requested) return;
          await interaction.reply({
            content: `<@${target.id}>`,
            embeds: [tradeEmbed(trade, offered, requested)],
            components: [tradeButtons(trade.id)],
          });
        },
      },
    ],
    buttons: [
      {
        route: ACCEPT_ROUTE,
        execute: async (interaction, [tradeId]) => {
          await deps.accept.run(tradeId as string, MemberId(interaction.user.id));
          await interaction.update({ content: "Troca concluída!", components: [] });
        },
      },
      {
        route: DECLINE_ROUTE,
        execute: async (interaction, [tradeId]) => {
          const trade = await deps.decline.run(tradeId as string, MemberId(interaction.user.id));
          const content = trade.status === "declined" ? "Troca recusada." : "Troca cancelada.";
          await interaction.update({ content, components: [] });
        },
      },
    ],
  };
};
