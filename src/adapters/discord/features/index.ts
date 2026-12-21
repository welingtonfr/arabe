import type { DiscordDeps } from "../deps.js";
import type { Feature } from "../router.js";
import { albumFeatures } from "./album/index.js";
import { economyFeature } from "./economy/feature.js";
import { shopFeature } from "./shop/feature.js";
import { staffFeature } from "./staff/feature.js";

export const allFeatures = (deps: DiscordDeps): Feature[] => [
  economyFeature(deps),
  shopFeature(deps),
  ...albumFeatures(deps),
  staffFeature(deps),
];
