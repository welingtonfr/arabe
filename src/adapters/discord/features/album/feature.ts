import { SlashCommandBuilder } from "discord.js";
import { MemberId } from "../../../../shared/index.js";
import type { DiscordDeps } from "../../deps.js";
import { inventoryEmbed } from "../../presenters.js";
import type { Feature } from "../../router.js";
import { ALBUM_PAGE_ROUTE, buildAlbumReply } from "./album-reply.js";

export const albumFeature = (deps: Pick<DiscordDeps, "albumView" | "defaultAlbumId" | "inventory">): Feature => ({
  commands: [
    {
      name: "album",
      definition: new SlashCommandBuilder()
        .setName("album")
        .setDescription("Mostra seu álbum")
        .addIntegerOption((o) => o.setName("pagina").setDescription("Página do álbum").setMinValue(1))
        .toJSON(),
      execute: async (interaction) => {
        await interaction.deferReply();
        await interaction.editReply(
          await buildAlbumReply(deps, interaction.user.id, interaction.options.getInteger("pagina") ?? 1),
        );
      },
    },
    {
      name: "inventario",
      definition: new SlashCommandBuilder().setName("inventario").setDescription("Lista suas cartas e repetidas").toJSON(),
      execute: async (interaction) => {
        const inventory = await deps.inventory.run(MemberId(interaction.user.id));
        await interaction.reply({ embeds: inventory.map(inventoryEmbed), ephemeral: true });
      },
    },
  ],
  buttons: [
    {
      route: ALBUM_PAGE_ROUTE,
      execute: async (interaction, [ownerId, page]) => {
        await interaction.deferUpdate();
        await interaction.editReply(await buildAlbumReply(deps, ownerId as string, Number(page)));
      },
    },
  ],
});
