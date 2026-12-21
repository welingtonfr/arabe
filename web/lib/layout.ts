export const SPREAD_WIDTH = 2400;
export const SPREAD_HEIGHT = 1400;
export const PAGE_WIDTH = 1200;

const COLUMNS = 4;
const SLOT_WIDTH = 255;
const SLOT_HEIGHT = 294;
const FIRST_X = 52;
const FIRST_Y = 37;
const STEP_X = 280;
const STEP_Y = 320;

export type PageSide = "left" | "right";

export interface SlotBox {
  left: string;
  top: string;
  width: string;
  height: string;
}

export function slotBox(side: PageSide, slotIndex: number): SlotBox {
  const x = FIRST_X + (slotIndex % COLUMNS) * STEP_X + (side === "right" ? PAGE_WIDTH : 0);
  const y = FIRST_Y + Math.floor(slotIndex / COLUMNS) * STEP_Y;
  const percent = (value: number, total: number) => `${(value / total) * 100}%`;
  return {
    left: percent(x, SPREAD_WIDTH),
    top: percent(y, SPREAD_HEIGHT),
    width: percent(SLOT_WIDTH, SPREAD_WIDTH),
    height: percent(SLOT_HEIGHT, SPREAD_HEIGHT),
  };
}

const SIGNATURE_COLUMNS = 3;
const SIGNATURE_CELL_WIDTH = 320;
const SIGNATURE_STEP_X = 340;
const SIGNATURE_FIRST_X = 100;

export type SignatureKind = "staff" | "member";

const SIGNATURE_AREAS: Record<SignatureKind, { firstY: number; stepY: number; rubricHeight: number; labelHeight: number; capacity: number }> = {
  staff: { firstY: 230, stepY: 190, rubricHeight: 112, labelHeight: 56, capacity: 9 },
  member: { firstY: 910, stepY: 140, rubricHeight: 84, labelHeight: 0, capacity: 9 },
};

export interface SignatureBox {
  rubric: SlotBox;
  label: SlotBox;
}

export function signatureBox(side: PageSide, kind: SignatureKind, index: number): SignatureBox | null {
  const area = SIGNATURE_AREAS[kind];
  if (index < 0 || index >= area.capacity) return null;
  const x = SIGNATURE_FIRST_X + (index % SIGNATURE_COLUMNS) * SIGNATURE_STEP_X + (side === "right" ? PAGE_WIDTH : 0);
  const y = area.firstY + Math.floor(index / SIGNATURE_COLUMNS) * area.stepY;
  const percent = (value: number, total: number) => `${(value / total) * 100}%`;
  const box = (top: number, height: number): SlotBox => ({
    left: percent(x, SPREAD_WIDTH),
    top: percent(top, SPREAD_HEIGHT),
    width: percent(SIGNATURE_CELL_WIDTH, SPREAD_WIDTH),
    height: percent(height, SPREAD_HEIGHT),
  });
  return { rubric: box(y, area.rubricHeight), label: box(y + area.rubricHeight + 6, area.labelHeight) };
}
