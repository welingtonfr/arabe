import type { DiscordDeps } from "../../deps.js";
import type { Feature } from "../../router.js";
import { albumFeature } from "./feature.js";
import { shareFeature } from "./share-feature.js";
import { signatureFeature } from "./signature-feature.js";
import { tradeFeature } from "./trade/feature.js";

export const albumFeatures = (deps: DiscordDeps): Feature[] => [albumFeature(deps), tradeFeature(deps), shareFeature(deps), signatureFeature(deps)];
