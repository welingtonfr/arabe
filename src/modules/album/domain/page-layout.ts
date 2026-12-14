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
