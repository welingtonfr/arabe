import { SlashCommandBuilder } from "discord.js";
import { MemberId } from "../../../../shared/index.js";
import type { DiscordDeps } from "../../deps.js";
import { balanceEmbed } from "../../presenters.js";
import type { Feature } from "../../router.js";

export const economyFeature = (deps: Pick<DiscordDeps, "balance">): Feature => ({
  commands: [
    {
      name: "saldo",
      definition: new SlashCommandBuilder().setName("saldo").setDescription("Mostra seus Floquinhos").toJSON(),
      execute: async (interaction) => {
        const balance = await deps.balance.run(MemberId(interaction.user.id));
        await interaction.reply({ embeds: [balanceEmbed(balance)], ephemeral: true });
      },
    },
  ],
});
