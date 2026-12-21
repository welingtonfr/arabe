import { PermissionFlagsBits, SlashCommandBuilder, type ChatInputCommandInteraction } from "discord.js";
import { MemberId } from "../../../../shared/index.js";
import type { DiscordDeps } from "../../deps.js";
import { money } from "../../presenters.js";
import type { Feature } from "../../router.js";
import { buildAlbumReply, type AlbumReplyDeps } from "../album/album-reply.js";

type StaffDeps = AlbumReplyDeps & Pick<DiscordDeps, "grantCoins" | "signAsStaff" | "removeSignature">;

const EVERYONE_FALLBACK_ROLE = "Staff";
type Subcommand = (interaction: ChatInputCommandInteraction) => Promise<void>;

const definition = new SlashCommandBuilder()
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
  )
  .addSubcommand((s) =>
    s
      .setName("assinar")
      .setDescription("Assina a página de assinaturas do álbum de um membro")
      .addUserOption((o) => o.setName("membro").setDescription("Membro").setRequired(true)),
  )
  .addSubcommand((s) =>
    s
      .setName("remover-assinatura")
      .setDescription("Remove a assinatura de alguém do álbum de um membro")
      .addUserOption((o) => o.setName("membro").setDescription("Dono do álbum").setRequired(true))
      .addUserOption((o) => o.setName("assinante").setDescription("Quem assinou").setRequired(true)),
  )
  .toJSON();

export const staffFeature = (deps: StaffDeps): Feature => {
  const subcommands: Record<string, Subcommand> = {
    album: async (interaction) => {
      const member = interaction.options.getUser("membro", true);
      await interaction.deferReply({ ephemeral: true });
      await interaction.editReply(await buildAlbumReply(deps, member.id, interaction.options.getInteger("pagina") ?? 1));
    },
    assinar: async (interaction) => {
      const member = interaction.options.getUser("membro", true);
      const staff = await interaction.guild?.members.fetch(interaction.user.id);
      const highestRole = staff?.roles.highest;
      const staffRole = highestRole && highestRole.id !== interaction.guildId ? highestRole.name : EVERYONE_FALLBACK_ROLE;
      await deps.signAsStaff.run({
        albumId: await deps.defaultAlbumId(),
        memberId: member.id,
        signerId: interaction.user.id,
        signerName: staff?.displayName ?? interaction.user.displayName,
        signerRole: staffRole,
      });
      await interaction.reply({ content: `Você assinou o álbum de <@${member.id}> como ${staffRole}.`, ephemeral: true });
    },
    "remover-assinatura": async (interaction) => {
      const member = interaction.options.getUser("membro", true);
      const signer = interaction.options.getUser("assinante", true);
      await deps.removeSignature.run({
        albumId: await deps.defaultAlbumId(),
        memberId: member.id,
        signerId: signer.id,
        actorId: interaction.user.id,
        actorIsStaff: true,
      });
      await interaction.reply({ content: `Assinatura de <@${signer.id}> removida do álbum de <@${member.id}>.`, ephemeral: true });
    },
    "dar-moedas": async (interaction) => {
      const member = interaction.options.getUser("membro", true);
      const amount = interaction.options.getInteger("quantidade", true);
      const balance = await deps.grantCoins.run(MemberId(member.id), amount, interaction.user.id);
      await interaction.reply({ content: `Saldo de <@${member.id}> agora: ${money(balance)}`, ephemeral: true });
    },
  };

  return {
    commands: [
      {
        name: "staff",
        definition,
        execute: async (interaction) => {
          await subcommands[interaction.options.getSubcommand()]?.(interaction);
        },
      },
    ],
  };
};
