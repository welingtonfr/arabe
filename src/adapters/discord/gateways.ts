import type { Client, TextBasedChannel } from "discord.js";
import type { AlbumMilestoneReached } from "../../modules/album/index.js";
import type { RoleGranter } from "../../modules/shop/index.js";
import type { MemberId } from "../../shared/index.js";
import { EmbedBuilder } from "discord.js";

export class DiscordRoleGranter implements RoleGranter {
  constructor(
    private readonly client: Client,
    private readonly guildId: string,
  ) {}

  async grant(memberId: MemberId, roleId: string): Promise<void> {
    const member = await this.member(memberId);
    if (member && !member.roles.cache.has(roleId)) await member.roles.add(roleId, "Loja do Fred: boost de XP");
  }

  async revoke(memberId: MemberId, roleId: string): Promise<void> {
    const member = await this.member(memberId);
    if (member?.roles.cache.has(roleId)) await member.roles.remove(roleId, "Boost de XP expirado");
  }

  private async member(memberId: MemberId) {
    const guild = await this.client.guilds.fetch(this.guildId);
    return guild.members.fetch(memberId).catch(() => null);
  }
}

export class DiscordStaffNotifier {
  constructor(
    private readonly client: Client,
    private readonly channelId: string,
  ) {}

  async notifyMilestone(event: AlbumMilestoneReached): Promise<void> {
    const channel = await this.client.channels.fetch(this.channelId).catch(() => null);
    if (!channel || !("send" in channel)) return;
    const embed = new EmbedBuilder()
      .setTitle(event.completed ? "Álbum completo!" : "Marco do álbum atingido")
      .setDescription(`<@${event.memberId}> alcançou **${event.milestone.percent}%** do álbum **${event.albumName}**.`)
      .setColor(event.completed ? 0xc0302d : 0x4c8a1e);
    await (channel as TextBasedChannel & { send: (o: unknown) => Promise<unknown> }).send({ embeds: [embed] });
  }
}
