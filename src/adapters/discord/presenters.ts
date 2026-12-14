import { AttachmentBuilder, EmbedBuilder, type ColorResolvable } from "discord.js";
import type { Card, InventoryAlbum, Rarity, Trade } from "../../modules/album/index.js";
import type { ShopItem } from "../../modules/shop/index.js";
import { gameConfig } from "../../config/game-config.js";

const RARITY_COLOR: Record<Rarity, ColorResolvable> = {
  common: 0xdce4ee,
  rare: 0x4c8a1e,
  epic: 0xc0302d,
};

const RARITY_LABEL: Record<Rarity, string> = { common: "Comum", rare: "Rara", epic: "Épica" };

export const money = (amount: number): string => `${amount} ${gameConfig.currency.emoji}`;

export const cardLabel = (card: Card): string => `#${String(card.number).padStart(2, "0")} ${card.name}`;

export function balanceEmbed(balance: number): EmbedBuilder {
  return new EmbedBuilder().setTitle("Seu saldo").setDescription(money(balance)).setColor(0xc0302d);
}

export function shopEmbed(items: readonly ShopItem[]): EmbedBuilder {
  return new EmbedBuilder()
    .setTitle("Loja do Fred")
    .setImage("attachment://banner.png")
    .setColor(0xc0302d)
    .addFields(
      items.map((item) => ({
        name: item.name,
        value: item.price === 0 ? "Grátis" : money(item.price),
        inline: true,
      })),
    );
}

export function inventoryEmbed(entry: InventoryAlbum): EmbedBuilder {
  const owned = entry.cards.filter((c) => c.quantity > 0);
  const lines = owned.length
    ? owned.map((c) => `${cardLabel(c.card)} — x${c.quantity}${c.duplicates ? ` (${c.duplicates} repetida${c.duplicates > 1 ? "s" : ""})` : ""}`)
    : ["Você ainda não tem cartas."];
  return new EmbedBuilder()
    .setTitle(`Inventário — ${entry.album.name}`)
    .setDescription(lines.join("\n"))
    .setFooter({
      text: `${entry.progress.owned}/${entry.progress.total} cartas (${entry.progress.percent}%) • ${entry.progress.duplicates} repetidas`,
    })
    .setColor(0x4c8a1e);
}

export function cardEmbeds(cards: readonly Card[], assetsRoot: string): { embeds: EmbedBuilder[]; files: AttachmentBuilder[] } {
  const files = cards.map((card, i) => new AttachmentBuilder(`${assetsRoot}/${card.imagePath}`, { name: `card-${i}.png` }));
  const embeds = cards.map((card, i) =>
    new EmbedBuilder()
      .setTitle(cardLabel(card))
      .setDescription(RARITY_LABEL[card.rarity])
      .setColor(RARITY_COLOR[card.rarity])
      .setThumbnail(`attachment://card-${i}.png`),
  );
  return { embeds, files };
}

export function tradeEmbed(trade: Trade, offered: Card, requested: Card): EmbedBuilder {
  return new EmbedBuilder()
    .setTitle("Proposta de troca")
    .setDescription(
      `<@${trade.proposerId}> oferece **${cardLabel(offered)}**\n<@${trade.targetId}> daria **${cardLabel(requested)}**` +
        (trade.fee > 0 ? `\nTaxa paga por quem propôs: ${money(trade.fee)}` : ""),
    )
    .setFooter({ text: "Expira em alguns minutos" })
    .setColor(0xdce4ee);
}
