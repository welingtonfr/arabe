import { cpSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";
import { beforeAll, describe, expect, it } from "vitest";
import { signatureCellInSpread } from "../domain/page-layout.js";
import type { PageRenderModel } from "../domain/page-model.js";
import { SharpAlbumRenderer } from "./sharp-album-renderer.js";

const OUTPUT_WIDTH = 1600;
const scale = OUTPUT_WIDTH / 2400;
let assetsRoot: string;

const staffModel = (index: number) => ({
  kind: "staff" as const,
  cell: signatureCellInSpread("left", "staff", index),
  rubricPath: "assinaturas/staff.png",
  name: `Staff ${index + 1}`,
  role: "Moderador",
});

const memberModel = (index: number) => ({
  kind: "member" as const,
  cell: signatureCellInSpread("left", "member", index),
  rubricPath: null,
  name: `Amigo ${index + 1}`,
  role: null,
});

const signaturesPage = (staff: number, members: number): PageRenderModel => ({
  albumName: "Natal 26",
  pageNumber: 2,
  backgroundPath: "natal-26/paginas/02.png",
  slots: [],
  signatures: [
    ...Array.from({ length: staff }, (_, index) => staffModel(index)),
    ...Array.from({ length: members }, (_, index) => memberModel(index)),
  ],
});

const cellPixels = async (image: Buffer, area: "staff" | "member", index: number) => {
  const { rubric, label } = signatureCellInSpread("left", area, index);
  return sharp(image)
    .extract({
      left: Math.round(rubric.x * scale),
      top: Math.round(rubric.y * scale),
      width: Math.round(rubric.width * scale),
      height: Math.round((label.y + label.height - rubric.y) * scale),
    })
    .raw()
    .toBuffer();
};

const meanDifference = (a: Buffer, b: Buffer): number => {
  let total = 0;
  for (let i = 0; i < a.length; i++) total += Math.abs((a[i] ?? 0) - (b[i] ?? 0));
  return total / a.length;
};

describe("SharpAlbumRenderer assinaturas", () => {
  beforeAll(async () => {
    assetsRoot = mkdtempSync(path.join(tmpdir(), "assets-"));
    mkdirSync(path.join(assetsRoot, "fonts"));
    mkdirSync(path.join(assetsRoot, "natal-26/paginas"), { recursive: true });
    mkdirSync(path.join(assetsRoot, "assinaturas"));
    cpSync("assets/fonts/Fredoka.ttf", path.join(assetsRoot, "fonts/Fredoka.ttf"));
    cpSync("assets/fonts/Caveat.ttf", path.join(assetsRoot, "fonts/Caveat.ttf"));
    cpSync("assets/natal-26/paginas/02.png", path.join(assetsRoot, "natal-26/paginas/02.png"));
    const stroke = '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="200"><path d="M20 140 C 80 20, 120 20, 150 120 S 230 180, 280 60" fill="none" stroke="#1b3a8a" stroke-width="14"/></svg>';
    writeFileSync(path.join(assetsRoot, "assinaturas/staff.png"), await sharp(Buffer.from(stroke)).png().toBuffer());
  });

  it("desenha staff e membros só nas células preenchidas", async () => {
    const renderer = new SharpAlbumRenderer(assetsRoot, OUTPUT_WIDTH);
    const empty = await renderer.render(signaturesPage(0, 0));
    const filled = await renderer.render(signaturesPage(2, 2));
    const changed = async (area: "staff" | "member", index: number) =>
      meanDifference(await cellPixels(empty, area, index), await cellPixels(filled, area, index));
    for (const index of [0, 1]) {
      expect(await changed("staff", index)).toBeGreaterThan(3);
      expect(await changed("member", index)).toBeGreaterThan(1);
    }
    for (const index of [2, 8]) {
      expect(await changed("staff", index)).toBeLessThan(0.5);
      expect(await changed("member", index)).toBeLessThan(0.5);
    }
  });
});
