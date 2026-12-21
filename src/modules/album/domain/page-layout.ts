export const SPREAD_WIDTH = 2400;
export const SPREAD_HEIGHT = 1400;
export const PAGE_WIDTH = 1200;
export const SLOTS_PER_PAGE = 16;

export interface SlotRect {
  x: number;
  y: number;
  width: number;
  height: number;
}
export type PageSide = "left" | "right";

const COLS = 4;
const SLOT_W = 255;
const SLOT_H = 294;
const FIRST_X = 52;
const FIRST_Y = 37;
const STEP_X = 280;
const STEP_Y = 320;

export const PAGE_SLOTS: readonly SlotRect[] = Array.from({ length: SLOTS_PER_PAGE }, (_, i) => ({
  x: FIRST_X + (i % COLS) * STEP_X,
  y: FIRST_Y + Math.floor(i / COLS) * STEP_Y,
  width: SLOT_W,
  height: SLOT_H,
}));

export function slotRectInSpread(side: PageSide, slotIndex: number): SlotRect {
  const r = PAGE_SLOTS[slotIndex];
  if (!r) throw new RangeError(`slot inválido: ${slotIndex}`);
  return { ...r, x: r.x + (side === "right" ? PAGE_WIDTH : 0) };
}

export const SIGNATURE_COLUMNS = 3;

export type SignatureArea = "staff" | "member";

interface AreaLayout {
  firstY: number;
  stepY: number;
  rubricHeight: number;
  labelHeight: number;
}

const SIGNATURE_CELL_WIDTH = 320;
const SIGNATURE_STEP_X = 340;
const SIGNATURE_FIRST_X = 100;

export const SIGNATURE_AREAS: Record<SignatureArea, AreaLayout> = {
  staff: { firstY: 230, stepY: 190, rubricHeight: 112, labelHeight: 56 },
  member: { firstY: 910, stepY: 140, rubricHeight: 84, labelHeight: 0 },
};

export interface SignatureCell {
  rubric: SlotRect;
  label: SlotRect;
}

export function signatureCellInSpread(side: PageSide, area: SignatureArea, index: number): SignatureCell {
  const layout = SIGNATURE_AREAS[area];
  const x = SIGNATURE_FIRST_X + (index % SIGNATURE_COLUMNS) * SIGNATURE_STEP_X + (side === "right" ? PAGE_WIDTH : 0);
  const y = layout.firstY + Math.floor(index / SIGNATURE_COLUMNS) * layout.stepY;
  return {
    rubric: { x, y, width: SIGNATURE_CELL_WIDTH, height: layout.rubricHeight },
    label: { x, y: y + layout.rubricHeight + 6, width: SIGNATURE_CELL_WIDTH, height: layout.labelHeight },
  };
}
