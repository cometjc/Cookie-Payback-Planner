// Usage: node scripts/perf/click-utility-smoke.mjs <game main.js> <version>
// Synthetic state only. No saves, running game, UI or timing claims.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {build} from 'esbuild';
import {context} from './core-smoke.mjs';

context.performance = performance;
context.PlaySound = () => {};
const bundle = await build({stdin: {contents: `import {CookiePaybackPlanner} from './src/core/predictor';
  import {tryAutoBuyFromMainLoop} from './src/core/lifecycle';
  globalThis.testPlanner = new CookiePaybackPlanner();
  globalThis.tryAutoBuy = () => tryAutoBuyFromMainLoop.call(globalThis.testPlanner);`, resolveDir: process.cwd()},
  bundle: true, write: false, format: 'iife', platform: 'browser', target: 'es2020'});
vm.runInContext(bundle.outputFiles[0].text, context, {timeout: 5000});
const game = context.Game, p = context.testPlanner;
p.config.isBanking = false;
p.performanceExperiment.buildingCpsCacheEnabled = false;
game.cookies = 1e40;
game.Objects.Grandma.amount = game.Objects.Grandma.bought = 100;
const mouse = game.Upgrades['Plastic mouse'];
assert(mouse && mouse.bought === 0);
game.buffs = {}; game.CalculateGains();
const before = game.unbuffedCps + 4 * game.computedMouseCps;
mouse.bought = 1; game.CalculateGains();
const after = game.unbuffedCps + 4 * game.computedMouseCps;
mouse.bought = 0;
p.measuredClicksPerSecond = 4;
let checked = 0;
for (const buffs of [{}, {frenzy: {time: 300, multCpS: 7}}, {click: {time: 300, multClick: 777}},
  {frenzy: {time: 300, multCpS: 7}, click: {time: 300, multClick: 777}}]) {
  game.buffs = buffs; game.CalculateGains();
  const originalCpc = game.computedMouseCps, originalCps = game.cookiesPs;
  p.smoothedClickCps = 4 * originalCpc; p.simBudgetRemaining = 100; p.simCache.clear();
  p.updateBestCpsAcceleration(mouse);
  const expected = (after - before) / (mouse.getPrice() / after);
  assert(Math.abs(mouse.BestCpsAcceleration / expected - 1) < 1e-10);
  assert.equal(mouse.bought, 0); assert.equal(game.cookiesPs, originalCps);
  assert.equal(game.computedMouseCps, originalCpc); checked++;
}
// Exercise native buy(), including its real RequiresConfirmation callback.
game.buffs = {}; game.CalculateGains();
game.Notify = () => {}; game.Popup = () => {}; game.setOnCrate = () => {};
game.tooltip.hide = () => {};
let prompts = 0; const prompt = () => {prompts++;}; game.Prompt = prompt;
game.buyMode = 1; game.promptOn = 0;
p.config.autoBuy = true; p.config.autoBuyLuck = false;
mouse.unlocked = 1; game.UpgradesInStore = [mouse];
p.autoBuyBestCandidate = mouse; p.autoBuyBestCandidateAt = Date.now();
context.tryAutoBuy(); assert.equal(mouse.bought, 1);
game.CalculateGains();
const steadyIncome = game.unbuffedCps + 4 * game.computedMouseCps;
p.observedTimedBuffEndAt.clear();
game.buffs = {frenzy: {time: 30, multCpS: 7}}; game.CalculateGains();
const firstSecondIncome = game.cookiesPs + 4 * game.computedMouseCps;
assert(Math.abs(p.estimateWaitSeconds(firstSecondIncome + 2 * steadyIncome, 0, game.unbuffedCps) - 3) < 1e-10);
game.buffs = {}; game.CalculateGains();
p.config.autoBuyLuck = true; p.config.isBanking = true; p.config.bankingSeconds = 10;
const purchases = ['Lucky day', 'Serendipity', 'Get lucky',
  'A festive hat', 'A crumbly egg', 'Dragon scale',
  'Dragon claw', 'Dragon fang', 'Dragon teddy bear',
  'Reindeer baking grounds', 'Weighted sleighs', 'Ho ho ho-flavored frosting',
  'Season savings', 'Toy workshop', "Santa's bottomless bag", "Santa's dominion",
  'Golden goose egg', 'Faberge egg', 'Wrinklerspawn', 'Omelette', 'Century egg',
  'Green yeast digestives', 'Fern tea', 'Ichor syrup', 'Fortune #100', 'Fortune #102',
  'Sacrificial rolling pins', 'One mind'];
for (const name of purchases) {
  const upgrade = game.Upgrades[name]; upgrade.unlocked = 1;
  game.UpgradesInStore = [game.Upgrades['Chocolate egg'], upgrade]; game.cookies = 1e40;
  p.simBudgetRemaining = 2;
  p.updateBestCpsAcceleration(upgrade);
  p.autoBuyBestCandidate = upgrade.BestCpsAcceleration > 0 ? upgrade : null;
  p.autoBuyBestCandidateAt = Date.now();
  context.tryAutoBuy();
  assert.equal(game.Upgrades['Chocolate egg'].bought, 0);
  assert.equal(upgrade.bought, 1, name); assert.equal(game.Prompt, prompt);
  game.CalculateGains(); assert(game.cookies >= p.getBankCookies());
}
assert.equal(prompts, 0); assert.equal(game.elderWrath, 1);
console.log(JSON.stringify({version: game.version, nativeClickCases: checked,
  nativePurchases: purchases.length + 1, buffExpiryWaitCases: 1, unwantedPrompts: prompts,
  scope: 'Synthetic core only; no live UI or other mods'}));
