import path from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { SPREAD_WIDTH, slotRectInSpread } from "../domain/page-layout.js";
import type { PageRenderModel } from "../domain/page-model.js";
import { SharpAlbumRenderer } from "./sharp-album-renderer.js";

const OUTPUT_WIDTH = 1600;
const scale = OUTPUT_WIDTH / SPREAD_WIDTH;
const renderer = new SharpAlbumRenderer(path.resolve("assets"), OUTPUT_WIDTH);

const model = (cardSlots: number[]): PageRenderModel => ({
  albumName: "Natal 26",
  pageNumber: 1,
  backgroundPath: "natal-26/paginas/01.png",
  signatures: [],
  slots: Array.from({ length: 16 }, (_, index) => ({
    rect: slotRectInSpread("right", index),
    cardImagePath: cardSlots.includes(index) ? `natal-26/cartas/${String(index + 1).padStart(2, "0")}.png` : null,
  })),
});

const slotPixels = async (image: Buffer, slotIndex: number) => {
  const rect = slotRectInSpread("right", slotIndex);
  return sharp(image)
    .extract({
      left: Math.round(rect.x * scale),
      top: Math.round(rect.y * scale),
      width: Math.round(rect.width * scale),
      height: Math.round(rect.height * scale),
    })
    .raw()
    .toBuffer();
};

const meanDifference = (a: Buffer, b: Buffer): number => {
  let total = 0;
  for (let i = 0; i < a.length; i++) total += Math.abs((a[i] ?? 0) - (b[i] ?? 0));
  return total / a.length;
};

describe("SharpAlbumRenderer", () => {
  it("gera PNG no tamanho de saída", async () => {
    const meta = await sharp(await renderer.render(model([0]))).metadata();
    expect(meta.format).toBe("png");
    expect(meta.width).toBe(OUTPUT_WIDTH);
    expect(meta.height).toBe(Math.round((1400 * OUTPUT_WIDTH) / 2400));
  });

  it("cada carta fica exatamente no seu slot", async () => {
    const empty = await renderer.render(model([]));
    const withCards = await renderer.render(model([4, 9]));
    for (const index of [4, 9]) {
      expect(meanDifference(await slotPixels(empty, index), await slotPixels(withCards, index))).toBeGreaterThan(20);
    }
    for (const index of [0, 1, 5, 12, 15]) {
      expect(meanDifference(await slotPixels(empty, index), await slotPixels(withCards, index))).toBeLessThan(2);
    }
  });
});
