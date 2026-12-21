import { ActionRowBuilder, ButtonBuilder, ButtonStyle, SlashCommandBuilder } from "discord.js";
import type { DiscordDeps } from "../../deps.js";
import { buttonId, type Feature } from "../../router.js";

const ACCEPT_ROUTE = "sign:accept";
const DECLINE_ROUTE = "sign:decline";

type SignatureDeps = Pick<DiscordDeps, "requestSignature" | "answerSignature" | "removeSignature" | "defaultAlbumId">;

const answerButtons = (signatureId: string) =>
  new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId(buttonId(ACCEPT_ROUTE, signatureId)).setLabel("Aceitar").setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId(buttonId(DECLINE_ROUTE, signatureId)).setLabel("Recusar").setStyle(ButtonStyle.Danger),
  );

export const signatureFeature = (deps: SignatureDeps): Feature => ({
  commands: [
    {
      name: "assinar",
      definition: new SlashCommandBuilder()
        .setName("assinar")
        .setDescription("Pede para assinar o álbum de alguém (o dono precisa aceitar)")
        .addUserOption((o) => o.setName("membro").setDescription("Dono do álbum").setRequired(true))
        .toJSON(),
      execute: async (interaction) => {
        const owner = interaction.options.getUser("membro", true);
        const signer = await interaction.guild?.members.fetch(interaction.user.id).catch(() => null);
        const signature = await deps.requestSignature.run({
          albumId: await deps.defaultAlbumId(),
          memberId: owner.id,
          signerId: interaction.user.id,
          signerName: signer?.displayName ?? interaction.user.displayName,
        });
        await interaction.reply({
          content: `<@${owner.id}>, <@${interaction.user.id}> quer assinar o seu álbum. Aceita?`,
          components: [answerButtons(signature.id)],
        });
      },
    },
    {
      name: "assinaturas",
      definition: new SlashCommandBuilder()
        .setName("assinaturas")
        .setDescription("Gerencia as assinaturas do seu álbum")
        .addSubcommand((s) =>
          s
            .setName("remover")
            .setDescription("Remove a assinatura de alguém do seu álbum")
            .addUserOption((o) => o.setName("assinante").setDescription("Quem assinou").setRequired(true)),
        )
        .toJSON(),
      execute: async (interaction) => {
        const signer = interaction.options.getUser("assinante", true);
        await deps.removeSignature.run({
          albumId: await deps.defaultAlbumId(),
          memberId: interaction.user.id,
          signerId: signer.id,
          actorId: interaction.user.id,
          actorIsStaff: false,
        });
        await interaction.reply({ content: `Assinatura de <@${signer.id}> removida do seu álbum.`, ephemeral: true });
      },
    },
  ],
  buttons: [
    {
      route: ACCEPT_ROUTE,
      execute: async (interaction, [signatureId]) => {
        await deps.answerSignature.accept(signatureId as string, interaction.user.id);
        await interaction.update({ content: "Assinatura aceita! Ela já aparece na página de assinaturas.", components: [] });
      },
    },
    {
      route: DECLINE_ROUTE,
      execute: async (interaction, [signatureId]) => {
        await deps.answerSignature.decline(signatureId as string, interaction.user.id);
        await interaction.update({ content: "Pedido de assinatura recusado.", components: [] });
      },
    },
  ],
});
