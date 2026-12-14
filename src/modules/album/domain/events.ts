import type { DomainEvent } from "../../../shared/index.js";
import type { Milestone } from "./album.js";

export interface AlbumMilestoneReached extends DomainEvent {
  type: "album.milestone-reached";
  memberId: string;
  albumId: string;
  albumName: string;
  milestone: Milestone;
  completed: boolean;
}

export interface TradeCompleted extends DomainEvent {
  type: "album.trade-completed";
  tradeId: string;
  proposerId: string;
  targetId: string;
}
