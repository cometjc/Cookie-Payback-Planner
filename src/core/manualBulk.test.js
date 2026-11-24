import {beforeEach, expect, it, vi} from "vitest";
const {game} = vi.hoisted(() => ({game: {}}));
vi.mock("./globals", () => ({Game: game}));
import {clickProduct} from "./lifecycle";
import {calcWaitingTime} from "../calc/sim";

function fixture(bulk = 100, amount = 123) {
  const item = {type: "building", id: 0, amount, bought: amount, getPrice: () => 10,
    getSumPrice: units => units * 10,
    buy: vi.fn(function(count = bulk) {
      if (game.buyMode === -1) {this.amount -= count; return;}
      for (let i = 0; i < count && game.cookies >= this.getPrice(); i++) {
        game.cookies -= this.getPrice(); this.amount++; this.bought++;
      }
    })};
  game.ObjectsById = [item];
  const p = {config: {isBanking: true}, getCurrentBuyCount: () => bulk, getBankCookies: () => 60,
    enterSandBox: b => ({item: b, amount: b.amount, bought: b.bought}),
    leaveSandBox: s => {s.item.amount = s.amount; s.item.bought = s.bought;},
    highPriorityIds: new Set(), purchaseRateWindow: {add: vi.fn()},
    estimateWaitSeconds: (price, cookies, cps) => Math.max(0, (price + 60 - cookies) / cps)};
  return {p, item};
}
beforeEach(() => Object.assign(game, {cookies: 10000, buyMode: 1, unbuffedCps: 10, CalculateGains() {}}));

it.each([10, 100])("manual x%s buys only to the next ownership multiple", bulk => {
  const {p, item} = fixture(bulk); clickProduct.call(p, 0);
  expect(item.amount).toBe(bulk === 10 ? 130 : 200);
  expect(item.buy.mock.calls).toEqual([[bulk === 10 ? 7 : 77]]);
});
it.each([10, 100])("manual x%s never buys a partial batch or spends the reserve", bulk => {
  const {p, item} = fixture(bulk); game.cookies = (bulk - 123 % bulk) * 10 + 59;
  clickProduct.call(p, 0);
  expect(item.buy).not.toHaveBeenCalled(); expect(item.amount).toBe(123);
  expect(p.pendingSimRecalc).toBe(true); expect(p.purchaseRateWindow.add).not.toHaveBeenCalled();
});
it("rechecks an affordable batch despite stale waiting text", () => {
  const {p, item} = fixture(); item.waitingTime = "10S";
  clickProduct.call(p, 0); expect(item.amount).toBe(200);
});
it("keeps native selling and single-buy behavior", () => {
  const {p, item} = fixture(); game.buyMode = -1; item.waitingTime = "10S";
  clickProduct.call(p, 0); expect(item.buy.mock.calls).toEqual([[]]); expect(item.amount).toBe(23);
  const next = fixture(1); game.buyMode = 1; clickProduct.call(next.p, 0);
  expect(next.item.amount).toBe(124); expect(next.item.buy.mock.calls).toEqual([[]]);
});
it.each([[10, "6S"], [100, "1M,16S"]])("x%s waiting time uses the remaining full batch price", (bulk, expected) => {
  const {p, item} = fixture(bulk); game.cookies = 70;
  expect(calcWaitingTime.call(p, item)).toBe(expected);
});
it("an aligned x100 holding waits for the next full 100", () => {
  const {p, item} = fixture(100, 200); game.cookies = 70;
  expect(calcWaitingTime.call(p, item)).toBe("1M,39S");
});
