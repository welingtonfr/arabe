export type RewardGrant =
  | { kind: "none" }
  | { kind: "coins"; amount: number }
  | { kind: "role"; roleId: string };
