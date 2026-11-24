import {beforeEach, expect, it, vi} from "vitest";
const {game} = vi.hoisted(() => ({game: {}}));
vi.mock("../core/globals", () => ({Game: game, l: vi.fn(), PlaySound: vi.fn(), Beautify: String}));
import {CookiePaybackPlanner} from "../core/predictor";

beforeEach(() => Object.assign(game, {cookieClicks: 100, computedMouseCps: 2,
  mouseCps: undefined,
  buffs: {}, fps: 30, buyBulk: 1, cookies: 1000, cookiesPsRaw: 100, cookiesPs: 100,
  unbuffedCps: 100, globalCpsMult: 1, Tiers: {}, Logic() {}, Win() {}, CpsAchievements: []}));

it("publishes count-based rates every 30 seconds, with current click value", () => {
  const clock = vi.spyOn(Date, "now"); let now = 100000; clock.mockImplementation(() => now);
  try {
    const p = new CookiePaybackPlanner(); p.sampleSmoothedClickCps();
    now += 10000; game.cookieClicks += 40; p.sampleSmoothedClickCps();
    expect(p.smoothedClickCps).toBe(0);
    now += 20000; game.cookieClicks += 80; p.sampleSmoothedClickCps();
    expect(p.measuredClicksPerSecond).toBe(4); expect(p.smoothedClickCps).toBe(8);
    now += 1000; game.cookieClicks += 100; p.sampleSmoothedClickCps();
    expect(p.measuredClicksPerSecond).toBe(4);
    game.computedMouseCps = 10; p.sampleSmoothedClickCps(); expect(p.smoothedClickCps).toBe(40);
    now += 301000; p.sampleSmoothedClickCps(); expect(p.measuredClicksPerSecond).toBe(0);
  } finally {clock.mockRestore();}
});
it.each(["rollback", "invalid", "clock rollback"])("clears click history on %s", reason => {
  const clock = vi.spyOn(Date, "now").mockReturnValue(100000);
  try {
    const p = new CookiePaybackPlanner(); p.sampleSmoothedClickCps();
    clock.mockReturnValue(130000); game.cookieClicks += 60; p.sampleSmoothedClickCps();
    expect(p.smoothedClickCps).toBe(4);
    if (reason === "rollback") game.cookieClicks = 0;
    if (reason === "invalid") game.cookieClicks = NaN;
    if (reason === "clock rollback") clock.mockReturnValue(90000);
    p.sampleSmoothedClickCps(); expect(p.smoothedClickCps).toBe(0); expect(p.measuredClicksPerSecond).toBe(0);
  } finally {clock.mockRestore();}
});

function simulation() {
  const p = new CookiePaybackPlanner(); p.config.isBanking = false;
  p.performanceExperiment.buildingCpsCacheEnabled = false;
  p.performanceExperiment.productionProjectionEnabled = false;
  p.measuredClicksPerSecond = 4; p.smoothedClickCps = 8; p.simBudgetRemaining = 10;
  const item = {type: "upgrade", id: 1, name: "Mouse", amount: 0, bought: 0, getPrice: () => 100};
  game.CalculateGains = () => {game.computedMouseCps = item.bought ? 3 : 2;};
  return {p, item};
}
it("values a pure click upgrade from native click gain and restores state", () => {
  const {p, item} = simulation(); p.updateBestCpsAcceleration(item);
  expect(item.BestCpsAcceleration).toBeCloseTo(4 / (100 / 112));
  expect(item.bought).toBe(0); expect(game.computedMouseCps).toBe(2);
});
it("gives no income benefit to click upgrades without measured clicks", () => {
  const {p, item} = simulation(); p.measuredClicksPerSecond = 0; p.smoothedClickCps = 0;
  p.updateBestCpsAcceleration(item); expect(item.BestCpsAcceleration).toBe(0);
});
it("removes temporary passive and click multipliers from long-term click benefit", () => {
  const {p, item} = simulation();
  game.buffs = {frenzy: {time: 300, multCpS: 7}, click: {time: 300, multClick: 777}};
  game.computedMouseCps = 2 * 7 * 777;
  game.CalculateGains = () => {game.computedMouseCps = (item.bought ? 3 : 2) * 7 * 777;};
  game.mouseCps = () => (item.bought ? 3 : 2) * 777;
  p.updateBestCpsAcceleration(item); expect(item.BestCpsAcceleration).toBeCloseTo(4 / (100 / 112));
});
it("preserves flat click gains during passive Frenzy", () => {
  const {p, item} = simulation(); game.cookiesPs = 700;
  game.buffs = {frenzy: {time: 300, multCpS: 7}};
  game.mouseCps = () => (item.bought ? 3 : 2);
  p.updateBestCpsAcceleration(item);
  expect(item.BestCpsAcceleration).toBeCloseTo(4 / (100 / 112)); expect(game.cookiesPs).toBe(700);
});
it("restores passive production when the click formula throws", () => {
  const {p, item} = simulation(); game.cookiesPs = 700;
  game.mouseCps = () => {throw Error("click hook");};
  expect(() => p.updateBestCpsAcceleration(item)).toThrow("click hook"); expect(game.cookiesPs).toBe(700);
});
it("keeps flat click income after passive Frenzy expires while waiting", () => {
  const {p} = simulation(); game.cookiesPs = 700;
  game.buffs = {frenzy: {time: 30, multCpS: 7}};
  game.mouseCps = () => 1; game.computedMouseCps = 1;
  expect(p.estimateWaitSeconds(1000, 0, 100)).toBeCloseTo(1 + (1000 - 704) / 104);
});
it("revalues CpS-dependent clicks and click multipliers across expiry", () => {
  const {p} = simulation(); game.cookiesPs = 700;
  game.buffs = {frenzy: {time: 30, multCpS: 7}, click: {time: 60, multClick: 10}};
  game.mouseCps = () => (1 + game.cookiesPs * .01) * 10;
  game.computedMouseCps = 80;
  // First second: 700 + 4*80. Second: 100 + 4*20. Then: 100 + 4*2.
  expect(p.estimateWaitSeconds(2000, 0, 100)).toBeCloseTo(2 + (2000 - 1020 - 180) / 108);
  expect(game.cookiesPs).toBe(700);
  expect(p.estimateWaitSeconds(800, 0, 100, 2)).toBeCloseTo(800 / 108);
});
it("invalidates equal-income cache entries when the underlying click rate changes", () => {
  const {p, item} = simulation(); p.updateBestCpsAcceleration(item);
  const score = item.BestCpsAcceleration;
  p.measuredClicksPerSecond = 8; // Same stored baseline income; different candidate benefit.
  p.updateBestCpsAcceleration(item); expect(item.BestCpsAcceleration).toBeGreaterThan(score);
});
it("includes native click changes when evaluating building targets", () => {
  const {p, item} = simulation(); item.type = "building"; item.amount = item.bought = 1; item.tieredUpgrades = {};
  item.getPrice = () => 100 * 100 ** (item.amount - 1);
  game.CalculateGains = () => {game.unbuffedCps = item.amount * 100; game.computedMouseCps = item.amount * 2;};
  p.updateBestCpsAcceleration(item);
  expect(item.BestCpsAcceleration).toBeCloseTo(108 / (100 / 216));
  expect(item.amount).toBe(1); expect(game.unbuffedCps).toBe(100);
});
