import {beforeEach, expect, it, vi} from "vitest";
const {game} = vi.hoisted(() => ({game: {}}));
vi.mock("./globals", () => ({Game: game}));
import {tryAutoBuyFromMainLoop} from "./lifecycle";

function fixture(name = "Lucky day") {
  const item = {type: "upgrade", name, id: 1, amount: 0, bought: 0, getPrice: () => 40,
    buy: vi.fn(function(bypass) {
      if (this.name === "One mind" && !bypass) {
        game.Prompt('<id RequiresConfirmation>warning', [["Yes", 'Game.UpgradesById[1].buy(1);Game.ClosePrompt();'], "No"]);
        return;
      }
      game.cookies -= this.getPrice(); this.bought = 1;
    })};
  game.UpgradesInStore = [item]; game.UpgradesById = [null, item];
  const p = {config: {autoBuy: true, autoBuyLuck: true, isBanking: true},
    simCache: new Map([["upgrade:1", {unranked:true}]]), strategyState:{scoreByItem:new Map()},
    autoBuyBestCandidate: null, autoBuyBestCandidateAt: Date.now(), autoBuyCandidateMaxAgeMs: 10000,
    estimateWaitSeconds: () => 0, getBankCookies: () => 60, getCurrentBuyCount: () => 1,
    isIgnored: u => !!u.isVaulted?.(), highPriorityIds: new Set(),
    autoBuyRateWindow: {add() {}}, purchaseRateWindow: {add() {}},
    enterSandBox: u => ({item: u, amount: u.amount, bought: u.bought}),
    leaveSandBox: s => {s.item.amount = s.amount; s.item.bought = s.bought;},
    autoBuyAttemptCount: 0, autoBuyBuyCount: 0, autoBuyFastTrackUiMs: 100};
  return {p, item};
}
beforeEach(() => Object.assign(game, {cookies: 100, buyMode: 1, promptOn: 0,
  OnAscend: 0, AscendTimer: 0, ReincarnateTimer: 0,
  unbuffedCps: 10, Prompt: vi.fn(), CalculateGains() {}}));

it.each(["Lucky day", "Serendipity", "Get lucky", "Future drop"])("buys affordable %s without an ROI candidate", name => {
  const {p, item} = fixture(name); tryAutoBuyFromMainLoop.call(p);
  expect(item.bought).toBe(1); expect(game.cookies).toBe(60);
});
it.each(["bank", "disabled", "vault", "ignored", "bought", "invalid price", "prompt", "OnAscend", "AscendTimer", "ReincarnateTimer"])("does not buy utility upgrade: %s", reason => {
  const {p, item} = fixture();
  if (reason === "bank") game.cookies = 99;
  if (reason === "disabled") p.config.autoBuyLuck = false;
  if (reason === "vault") item.isVaulted = () => true;
  if (reason === "ignored") p.isIgnored = () => true;
  if (reason === "bought") item.bought = 1;
  if (reason === "invalid price") item.getPrice = () => NaN;
  if (reason === "prompt") game.promptOn = 1;
  if (["OnAscend", "AscendTimer", "ReincarnateTimer"].includes(reason)) game[reason] = 1;
  tryAutoBuyFromMainLoop.call(p); expect(item.buy).not.toHaveBeenCalled();
});
it("confirms only the known warning synchronously caused by this auto-buy", () => {
  const {p, item} = fixture("One mind"); p.autoBuyBestCandidate = item;
  const original = game.Prompt; tryAutoBuyFromMainLoop.call(p);
  expect(item.bought).toBe(1); expect(game.cookies).toBe(60);
  expect(original).not.toHaveBeenCalled(); expect(game.Prompt).toBe(original);
});
it.each(["unknown", "different action", "different marker"])("keeps %s warning manual", reason => {
  const {p, item} = fixture(reason === "unknown" ? "Other upgrade" : "One mind");
  p.autoBuyBestCandidate = item;
  const text = reason === "different marker" ? "warning" : "<id RequiresConfirmation>warning";
  const action = reason === "different action" ? "other action" : 'Game.UpgradesById[1].buy(1);Game.ClosePrompt();';
  item.buy.mockImplementation(() => game.Prompt(text, [["Yes", action], "No"]));
  const original = game.Prompt; tryAutoBuyFromMainLoop.call(p);
  expect(original).toHaveBeenCalledOnce(); expect(game.Prompt).toBe(original); expect(item.bought).toBe(0);
});
it("restores Prompt when buying throws", () => {
  const {p, item} = fixture("One mind"); p.autoBuyBestCandidate = item;
  item.buy.mockImplementation(() => {throw Error("buy failed");}); const original = game.Prompt;
  expect(() => tryAutoBuyFromMainLoop.call(p)).toThrow("buy failed"); expect(game.Prompt).toBe(original);
});
it("preflights the post-upgrade reserve without spending", () => {
  const {p, item} = fixture(); p.getBankCookies = () => item.bought ? 80 : 60;
  tryAutoBuyFromMainLoop.call(p);
  expect(item.buy).not.toHaveBeenCalled(); expect(item.bought).toBe(0); expect(game.cookies).toBe(100);
});

it.each(["pending", "ranked", "scored", "toggle", "Chocolate egg"])("does not prioritize %s", reason => {
  const {p,item} = fixture(reason);
  if (reason === "pending") p.highPriorityIds.add("upgrade:1");
  if (reason === "ranked") p.simCache.clear();
  if (reason === "scored") p.strategyState.scoreByItem.set("upgrade:1", 1);
  if (reason === "toggle") item.pool = "toggle";
  tryAutoBuyFromMainLoop.call(p);
  expect(item.buy).not.toHaveBeenCalled();
});
