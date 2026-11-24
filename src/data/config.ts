export interface Config {
  enableSort: boolean;
  sortGrandmapocalypse: boolean;
  sortWizardTower: boolean;
  autoBuy: boolean;
  autoBuyLuck: boolean;
  color0: string;
  color1: string;
  color7: string;
  color15: string;
  colorLast: string;
  isBanking: boolean;
  bankingSeconds: number | boolean;
  updateMS: number;
  enablePerfProfiler: boolean;
  experimentalBatch: boolean;
  maxHelperChains: number;
  maxHelperBuysPerItem: number;
}

export const defaultConfig: Config = {
  enableSort: true,
  sortGrandmapocalypse: true,
  sortWizardTower: true,
  autoBuy: false,
  autoBuyLuck: true,
  color0: "#00ffff",
  color1: "#00ff00",
  color7: "#ffd939",
  color15: "#ff4d4d",
  colorLast: "#de4dff",
  isBanking: true,
  bankingSeconds: true,
  updateMS: 1000,
  enablePerfProfiler: false,
  experimentalBatch: false,
  maxHelperChains: 4,
  maxHelperBuysPerItem: 100,
};

export const defaultStrategySettings = {
  lookaheadTopK: 9,
  frontierLimit: 5,
  depthLimit: 3,
  strategyAStarMaxExpand: 140,
  strategyAStarOpenLimit: 220,
  strategyAStarHeuristicWeight: 0.35,
  strategyAStarIncrementalBudgetMs: 1.6,
  strategyAStarMaxIncrementalStreak: 4,
  strategyBudgetMs: 5.2,
  strategySmoothing: 0.62,
  strategyRecomputeMs: 320,
  strategyFullRefreshMs: 1200,
  strategyHorizonMinSec: 30,
  strategyHorizonMaxSec: 7200,
  strategyHorizonScale: 12,
  strategyHorizonLongWeight: 0.35,
};
