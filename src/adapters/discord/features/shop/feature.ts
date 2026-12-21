import { ActionRowBuilder, AttachmentBuilder, ButtonBuilder, ButtonStyle, SlashCommandBuilder } from "discord.js";
import { MemberId } from "../../../../shared/index.js";
import type { DiscordDeps } from "../../deps.js";
import { cardEmbeds, shopEmbed } from "../../presenters.js";
import { buttonId, type Feature } from "../../router.js";

const BUY_ROUTE = "shop:buy";

export const shopFeature = (deps: Pick<DiscordDeps, "purchase" | "assetsRoot">): Feature => ({
  commands: [
    {
      name: "loja",
      definition: new SlashCommandBuilder().setName("loja").setDescription("Abre a Loja do Fred").toJSON(),
      execute: async (interaction) => {
        const items = deps.purchase.listItems();
        const buttons = items.map((item) =>
          new ButtonBuilder().setCustomId(buttonId(BUY_ROUTE, item.id)).setLabel(item.name).setStyle(ButtonStyle.Success),
        );
        await interaction.reply({
          embeds: [shopEmbed(items)],
          files: [new AttachmentBuilder(`${deps.assetsRoot}/natal-26/loja/banner.png`, { name: "banner.png" })],
          components: [new ActionRowBuilder<ButtonBuilder>().addComponents(buttons)],
        });
      },
    },
  ],
  buttons: [
    {
      route: BUY_ROUTE,
      execute: async (interaction, [itemId]) => {
        await interaction.deferReply({ ephemeral: true });
        const result = await deps.purchase.run(MemberId(interaction.user.id), itemId as string);
        if (result.kind === "booster") {
          const { embeds, files } = cardEmbeds(result.cards, deps.assetsRoot);
          await interaction.editReply({ content: "Você abriu um booster!", embeds, files });
          return;
        }
        const expiresAt = Math.floor(result.expiresAt.getTime() / 1000);
        await interaction.editReply({ content: `Boost de XP ativo até <t:${expiresAt}:f>.` });
      },
    },
  ],
});
