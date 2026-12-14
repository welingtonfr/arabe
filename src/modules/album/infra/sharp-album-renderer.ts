import sharp from "sharp";
import type { AlbumRenderer } from "../application/ports.js";
import type { PageRenderModel } from "../domain/page-model.js";

export class SharpAlbumRenderer implements AlbumRenderer {
  constructor(
    private readonly assetsRoot: string,
    private readonly outputWidth = 1600,
  ) {}

  async render(model: PageRenderModel): Promise<Buffer> {
    const layers = await Promise.all(
      model.slots
        .filter((slot) => slot.cardImagePath !== null)
        .map(async (slot) => ({
          input: await sharp(this.resolve(slot.cardImagePath as string))
            .resize(slot.rect.width, slot.rect.height, { fit: "cover" })
            .png()
            .toBuffer(),
          left: slot.rect.x,
          top: slot.rect.y,
        })),
    );
    const composed = await sharp(this.resolve(model.backgroundPath)).composite(layers).png().toBuffer();
    return sharp(composed).resize({ width: this.outputWidth }).png({ compressionLevel: 9 }).toBuffer();
  }

  private resolve(relativePath: string): string {
    return `${this.assetsRoot}/${relativePath}`;
  }
}
