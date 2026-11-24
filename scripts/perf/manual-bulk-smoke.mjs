// Usage: node scripts/perf/manual-bulk-smoke.mjs <game main.js> <version>
// Synthetic native core only; no saves, UI or running game.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {build} from 'esbuild';
import {context} from './core-smoke.mjs';
context.performance = performance; context.PlaySound = () => {};
const bundle = await build({stdin: {contents: `import {CookiePaybackPlanner} from './src/core/predictor';
  import {clickProduct} from './src/core/lifecycle';
  globalThis.p = new CookiePaybackPlanner(); globalThis.click = id => clickProduct.call(globalThis.p, id);`,
  resolveDir: process.cwd()}, bundle: true, write: false, format: 'iife', platform: 'browser'});
vm.runInContext(bundle.outputFiles[0].text, context);
const game = context.Game, p = context.p, item = game.Objects.Grandma;
p.config.isBanking = false; item.refresh = () => {};
game.buyMode = 1;
for (const bulk of [10, 100]) {
  game.buyBulk = bulk; item.amount = item.bought = 123; game.CalculateGains();
  game.cookies = item.getPrice() * 1.1;
  const cash = game.cookies;
  assert(p.calcWaitingTime(item), 'Full batch must display a waiting time');
  context.click(item.id); assert.equal(item.amount, 123); assert.equal(game.cookies, cash);
  game.cookies = 1e80; item.waitingTime = 'stale wait'; context.click(item.id);
  assert.equal(item.amount, bulk === 10 ? 130 : 200);
  assert.equal(p.calcWaitingTime(item), '');
}
console.log(JSON.stringify({version: game.version, bulkModes: [10, 100],
  checks: 'Native partial batches blocked; waits displayed; affordable clicks reach next multiple; stale waits rechecked'}));
