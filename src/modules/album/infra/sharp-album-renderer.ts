import sharp from "sharp";
import type { AlbumRenderer } from "../application/ports.js";
import type { SlotRect } from "../domain/page-layout.js";
import type { PageRenderModel, PageRenderSignature } from "../domain/page-model.js";

type Layer = { input: Buffer; left: number; top: number };

const INK = "#2a0f0d";
const NAME_FONT_SIZE = 30;
const ROLE_FONT_SIZE = 22;
const HANDWRITING_FONT_SIZE = 64;

const escapeMarkup = (text: string): string => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export class SharpAlbumRenderer implements AlbumRenderer {
  private readonly fontFile: string;
  private readonly handwritingFontFile: string;

  constructor(
    private readonly assetsRoot: string,
    private readonly outputWidth = 1600,
  ) {
    this.fontFile = this.resolve("fonts/Fredoka.ttf");
    this.handwritingFontFile = this.resolve("fonts/Caveat.ttf");
  }

  async render(model: PageRenderModel): Promise<Buffer> {
    const cardLayers = await Promise.all(
      model.slots
        .filter((slot) => slot.cardImagePath !== null)
        .map((slot) => this.cardLayer(slot.rect, slot.cardImagePath as string)),
    );
    const signatureLayers = (await Promise.all(model.signatures.map((s) => this.signatureLayers(s)))).flat();
    const composed = await sharp(this.resolve(model.backgroundPath))
      .composite([...cardLayers, ...signatureLayers])
      .png()
      .toBuffer();
    return sharp(composed).resize({ width: this.outputWidth }).png({ compressionLevel: 9 }).toBuffer();
  }

  private async cardLayer(rect: SlotRect, imagePath: string): Promise<Layer> {
    const input = await sharp(this.resolve(imagePath))
      .resize(rect.width, rect.height, { fit: "cover" })
      .png()
      .toBuffer();
    return { input, left: rect.x, top: rect.y };
  }

  private async signatureLayers(signature: PageRenderSignature): Promise<Layer[]> {
    if (signature.kind === "member") return [await this.handwrittenName(signature)];
    const { rubric, label } = signature.cell;
    const rubricImage = await sharp(this.resolve(signature.rubricPath as string))
      .resize(rubric.width, rubric.height, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toBuffer();
    const name = await this.centeredText(signature.name, { fontSize: NAME_FONT_SIZE, opacity: 1, area: label, offsetY: 0 });
    const role = await this.centeredText(signature.role ?? "", {
      fontSize: ROLE_FONT_SIZE,
      opacity: 0.75,
      area: label,
      offsetY: NAME_FONT_SIZE + 10,
    });
    return [{ input: rubricImage, left: rubric.x, top: rubric.y }, name, role];
  }

  private handwrittenName(signature: PageRenderSignature): Promise<Layer> {
    const { rubric } = signature.cell;
    return this.centeredText(signature.name, {
      fontSize: HANDWRITING_FONT_SIZE,
      opacity: 1,
      area: { ...rubric, height: rubric.height },
      offsetY: 0,
      font: { family: "Caveat", file: this.handwritingFontFile },
      verticalAlign: "bottom",
    });
  }

  private async centeredText(
    text: string,
    options: {
      fontSize: number;
      opacity: number;
      area: SlotRect;
      offsetY: number;
      font?: { family: string; file: string };
      verticalAlign?: "top" | "bottom";
    },
  ): Promise<Layer> {
    const { fontSize, opacity, area, offsetY, font = { family: "Fredoka", file: this.fontFile }, verticalAlign = "top" } = options;
    const markup = `<span foreground="${INK}" alpha="${Math.round(opacity * 100)}%" font_size="${fontSize * 1024}">${escapeMarkup(text)}</span>`;
    const input = await sharp({
      text: { text: markup, font: font.family, fontfile: font.file, width: area.width, rgba: true },
    })
      .png()
      .toBuffer();
    const { width = 0, height = 0 } = await sharp(input).metadata();
    const top = verticalAlign === "bottom" ? area.y + area.height - height : area.y + offsetY;
    return { input, left: area.x + Math.max(0, Math.round((area.width - width) / 2)), top: Math.max(0, top) };
  }

  private resolve(relativePath: string): string {
    return `${this.assetsRoot}/${relativePath}`;
  }
}
