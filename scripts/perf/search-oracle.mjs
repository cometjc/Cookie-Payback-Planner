// Offline A* tuning against exhaustive paths. No game, saves, DOM or native-gains timing.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {build} from 'esbuild';
const bundle = await build({stdin: {contents: `export * from './src/search/algorithms';
  export {defaultStrategySettings} from './src/data/config';`, resolveDir: process.cwd()},
  bundle: true, write: false, format: 'iife', globalName: 'search', platform: 'node'});
const game = {cookies: 0, unbuffedCps: 1}, context = vm.createContext({Game: game, performance});
vm.runInContext(bundle.outputFiles[0].text, context);
const api = context.search, horizons = {shortSec: 30, longSec: 120, longWeight: .5};
const variants = [
  {maxExpand: 140, openLimit: 220, weight: .35},
  {maxExpand: 300, openLimit: 220, weight: .35},
  {maxExpand: 600, openLimit: 600, weight: 0},
  {maxExpand: 600, openLimit: 600, weight: .35},
  {maxExpand: 600, openLimit: 600, weight: 1},
  {maxExpand: 1000, openLimit: 1000, weight: 1},
];
const summary = variants.map(settings => ({...settings, fixtures: 0, top3Mismatches: 0, times: [], maxNodes: 0}));
let fixtures = 0;
const top3 = scores => JSON.stringify([...scores].sort((a,b) => b[1]-a[1]).slice(0,3).map(([token]) => token));
for (const size of [5, 9]) for (const bank of [0, 25]) for (const cookies of [0, 100]) for (const cps of [1, 100]) {
  Object.assign(game, {cookies, unbuffedCps: cps}); fixtures++;
  const items = [10,35,120,400,900,2500,10000,25000,100000].slice(0,size).map((price,id) =>
    ({id, type: 'building', getPrice: () => price, SingleCps: [1,5,25,90,100,450,600,2000,2500][id],
      BestCpsAcceleration: 0, BestWaitTime: 0}));
  const planner = {strategySettings: {...api.defaultStrategySettings}, strategyState: {expandedNodes: 0, timeoutCount: 0,
    budgetHitCount: 0, astarBudgetHitCount: 0, openPeak: 0}, isIgnored: () => false,
    getBankCookies: () => bank, estimateWaitSeconds: (price,money,rate) => Math.max(0,(price+bank-money)/rate)};
  const candidates = api.buildCandidatePool(planner, items, horizons);
  const oracle = new Map(items.map(x => [`building:${x.id}`, 0]));
  function visit(state) {
    for (const c of candidates) {
      if (state.visited.includes(c.token)) continue;
      const e = api.evaluateCandidateUtility(planner,c.item,state.cookies,state.cps,horizons,state.elapsedSec);
      const next = {score: state.score+e.utility*.7**state.visited.length,
        cookies: state.cookies>=c.item.getPrice()+bank ? state.cookies-c.item.getPrice() : bank,
        cps: Math.max(1,state.cps+e.gain), elapsedSec: state.elapsedSec+Math.max(0,e.wait), visited: [...state.visited,c.token]};
      const first = next.visited[0]; oracle.set(first, Math.max(oracle.get(first), next.score));
      if (next.visited.length < 3) visit(next);
    }
  }
  visit({score:0,cookies,cps,elapsedSec:0,visited:[]});
  for (const row of summary) {
    Object.assign(planner.strategySettings, {strategyAStarMaxExpand:row.maxExpand,
      strategyAStarOpenLimit:row.openLimit,strategyAStarHeuristicWeight:row.weight});
    let result;
    for (let repeat=0;repeat<6;repeat++) {
      planner.strategyState.expandedNodes=0;
      const start=performance.now(); result=api.runAStarSearch(planner,items,performance.now()+10000,horizons);
      if (repeat) row.times.push(performance.now()-start);
      row.maxNodes=Math.max(row.maxNodes,planner.strategyState.expandedNodes);
    }
    row.fixtures++; if (top3(result.scores)!==top3(oracle)) row.top3Mismatches++;
    if (row.maxExpand>=600 && row.openLimit>=600) {
      for (const [token,value] of oracle) assert(Math.abs(result.scores.get(token)-value)<=1e-10*Math.max(1,Math.abs(value)));
    }
  }
}
const rows=summary.map(({times,...row}) => {times.sort((a,b)=>a-b); return {...row,p95Ms:times[Math.floor(times.length*.95)],maxMs:times.at(-1)};});
assert(rows.some(row=>row.top3Mismatches===0));
console.log(JSON.stringify({fixtures,rows,scope:'Synthetic depth-3 scalar model; excludes native gains, UI and other mods. Not a universal optimum.'},null,2));
