export interface BoosterItem {
  id: string;
  kind: "booster";
  name: string;
  price: number;
  boosterId: string;
}

export interface XpRoleItem {
  id: string;
  kind: "xp-role";
  name: string;
  price: number;
  roleId: string | null;
  durationMs: number;
}

export type ShopItem = BoosterItem | XpRoleItem;
