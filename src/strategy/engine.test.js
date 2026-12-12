import {beforeEach, expect, it, vi} from "vitest";
const {game, full, incremental} = vi.hoisted(() => ({game: {}, full: vi.fn(), incremental: vi.fn()}));
vi.mock("../core/globals", () => ({Game: game}));
vi.mock("../search/algorithms", () => ({
  assignBaselineStrategyScores: items => new Map(items.map(item => [`building:${item.id}`, item.BestCpsAcceleration])),
  buildCandidatePool: () => [], deriveDynamicHorizon: () => ({shortSec:30,longSec:120,longWeight:.5}),
  getStrategyStateSignature: () => "stable", runAStarSearch: full, runIncrementalAStarSearch: incremental,
}));
import {CookiePaybackPlanner} from "../core/predictor";
import {refreshStrategyScores} from "./engine";
beforeEach(() => {
  Object.assign(game,{cookies:100,unbuffedCps:10,cookiesPsRaw:10,globalCpsMult:1,buyBulk:100,buffs:{}});
  full.mockReset(); incremental.mockReset();
  full.mockReturnValue({scores:new Map([["building:0",5]]),frontier:[],mode:"full",algorithm:"astar",budgetHit:false,progressCount:1,openPeak:1});
});
it("always runs A* and discards legacy saved strategy controls", () => {
  const p = new CookiePaybackPlanner(); p.updateUI = vi.fn();
  const settings = {...p.strategySettings};
  p.load(JSON.stringify({strategyAlgorithm:"beam",beamWidth:999,strategyAStarMaxExpand:9999,bankingSeconds:120}));
  expect(p.strategySettings).toEqual(settings); expect(p.config.bankingSeconds).toBe(120);
  expect(JSON.parse(p.save())).not.toHaveProperty("strategyAlgorithm");
  expect(JSON.parse(p.save())).not.toHaveProperty("strategyAStarMaxExpand");
  refreshStrategyScores(p,[],100000); expect(full).toHaveBeenCalledOnce();
});
it.each(["timeout","exception"])("uses native baseline scores on A* %s without another search algorithm", reason => {
  const p = new CookiePaybackPlanner();
  p.strategyState.scoreByItem.set("building:0",100);
  if(reason==="timeout") full.mockReturnValue({scores:new Map(),budgetHit:true,progressCount:0});
  else full.mockImplementation(() => {throw Error("search failed");});
  refreshStrategyScores(p,[{id:0,BestCpsAcceleration:3}],100000);
  expect(p.strategyState.scoreByItem.get("building:0")).toBe(3);
  expect(p.strategyState.frontier).toEqual([]); expect(p.strategyState.astarFallbackCount).toBe(1);
  expect(incremental).not.toHaveBeenCalled();
});
it("replaces stale rankings on the first refresh after a purchase", () => {
  const p = new CookiePaybackPlanner();
  refreshStrategyScores(p, [], 100000);
  p.autoBuyBestCandidate = {id:0};
  p.recordPurchaseUnits(0);
  refreshStrategyScores(p, [], 100050);
  expect(full).toHaveBeenCalledOnce();
  p.recordPurchaseUnits(1);
  expect(p.autoBuyBestCandidate).toBeNull();
  full.mockReturnValue({scores:new Map([["building:0",1],["building:1",2]]),mode:"full",frontier:[]});
  refreshStrategyScores(p, [], 100100);
  expect(full).toHaveBeenCalledTimes(2);
  expect([...p.strategyState.scoreByItem.values()]).toEqual([1,2]);
});
