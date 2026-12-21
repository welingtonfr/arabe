import { ActionRowBuilder, AttachmentBuilder, ButtonBuilder, ButtonStyle, type InteractionEditReplyOptions } from "discord.js";
import { MemberId } from "../../../../shared/index.js";
import type { DiscordDeps } from "../../deps.js";
import { buttonId } from "../../router.js";

export const ALBUM_PAGE_ROUTE = "album:page";

export type AlbumReplyDeps = Pick<DiscordDeps, "albumView" | "defaultAlbumId">;

const pageButton = (ownerId: string, targetPage: number, label: string, disabled: boolean): ButtonBuilder =>
  new ButtonBuilder()
    .setCustomId(buttonId(ALBUM_PAGE_ROUTE, ownerId, targetPage))
    .setLabel(label)
    .setStyle(ButtonStyle.Secondary)
    .setDisabled(disabled);

export async function buildAlbumReply(
  deps: AlbumReplyDeps,
  ownerId: string,
  pageNumber: number,
): Promise<InteractionEditReplyOptions> {
  const view = await deps.albumView.run(MemberId(ownerId), await deps.defaultAlbumId(), pageNumber);
  const { owned, total, percent, duplicates } = view.progress;
  const navigation =
    view.pageCount > 1
      ? [
          new ActionRowBuilder<ButtonBuilder>().addComponents(
            pageButton(ownerId, pageNumber - 1, "◀", pageNumber <= 1),
            pageButton(ownerId, pageNumber + 1, "▶", pageNumber >= view.pageCount),
          ),
        ]
      : [];
  return {
    content: `**${view.albumName}** — página ${pageNumber}/${view.pageCount} • ${owned}/${total} cartas (${percent}%) • ${duplicates} repetidas`,
    files: [new AttachmentBuilder(view.image, { name: "album.png" })],
    components: navigation,
  };
}
