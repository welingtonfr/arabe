import { SlashCommandBuilder } from "discord.js";
import type { DiscordDeps } from "../../deps.js";
import type { Feature } from "../../router.js";

type ShareDeps = Pick<DiscordDeps, "saveProfile" | "webBaseUrl">;

export const shareFeature = (deps: ShareDeps): Feature => ({
  commands: [
    {
      name: "compartilhar",
      definition: new SlashCommandBuilder()
        .setName("compartilhar")
        .setDescription("Gera o link público do seu álbum")
        .toJSON(),
      execute: async (interaction) => {
        const { user } = interaction;
        await deps.saveProfile({
          memberId: user.id,
          username: user.username,
          displayName: user.displayName,
          avatarUrl: user.displayAvatarURL({ extension: "png", size: 256 }),
        });
        const link = `${deps.webBaseUrl.replace(/\/$/, "")}/album/${user.id}`;
        await interaction.reply({ content: `Seu álbum público: ${link}`, ephemeral: true });
      },
    },
  ],
});
