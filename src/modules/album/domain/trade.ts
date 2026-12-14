import { DomainError } from "../../../shared/index.js";
import { assertHasDuplicate, type Collection } from "./collection.js";

export type TradeStatus = "pending" | "accepted" | "declined" | "expired" | "cancelled";

export interface Trade {
  id: string;
  proposerId: string;
  targetId: string;
  offeredCardId: string;
  requestedCardId: string;
  fee: number;
  status: TradeStatus;
  createdAt: Date;
  expiresAt: Date;
}

export interface ProposeTradeParams {
  id: string;
  proposerId: string;
  targetId: string;
  offeredCardId: string;
  requestedCardId: string;
  fee: number;
  now: Date;
  expiresInMs: number;
}

export function proposeTrade(
  params: ProposeTradeParams,
  proposerCollection: Collection,
  targetCollection: Collection,
): Trade {
  if (params.proposerId === params.targetId) throw new DomainError("TRADE_WITH_SELF");
  if (params.offeredCardId === params.requestedCardId) throw new DomainError("TRADE_SAME_CARD");
  assertHasDuplicate(proposerCollection, params.offeredCardId, "PROPOSER_LACKS_DUPLICATE");
  assertHasDuplicate(targetCollection, params.requestedCardId, "TARGET_LACKS_DUPLICATE");
  return {
    id: params.id,
    proposerId: params.proposerId,
    targetId: params.targetId,
    offeredCardId: params.offeredCardId,
    requestedCardId: params.requestedCardId,
    fee: params.fee,
    status: "pending",
    createdAt: params.now,
    expiresAt: new Date(params.now.getTime() + params.expiresInMs),
  };
}

export function assertAcceptable(
  trade: Trade,
  acceptorId: string,
  now: Date,
  proposerCollection: Collection,
  targetCollection: Collection,
): void {
  if (trade.status !== "pending") throw new DomainError("TRADE_NOT_PENDING");
  if (trade.targetId !== acceptorId) throw new DomainError("NOT_TRADE_TARGET");
  if (now.getTime() >= trade.expiresAt.getTime()) throw new DomainError("TRADE_EXPIRED");
  assertHasDuplicate(proposerCollection, trade.offeredCardId, "PROPOSER_LACKS_DUPLICATE");
  assertHasDuplicate(targetCollection, trade.requestedCardId, "TARGET_LACKS_DUPLICATE");
}

export function withStatus(trade: Trade, status: TradeStatus): Trade {
  if (trade.status !== "pending") throw new DomainError("TRADE_NOT_PENDING");
  return { ...trade, status };
}
