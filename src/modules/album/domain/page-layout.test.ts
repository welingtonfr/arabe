import { expect, it } from "vitest";
import { PAGE_SLOTS, slotRectInSpread } from "./page-layout.js";

it("16 slots por página e posições medidas da Capa Natal", () => {
  expect(PAGE_SLOTS).toHaveLength(16);
  expect(slotRectInSpread("right", 0)).toMatchObject({ x: 1252, y: 37 });
  expect(slotRectInSpread("right", 15)).toMatchObject({ x: 2092, y: 997 });
});
