import {afterEach, expect, it, vi} from 'vitest';
const {game, ids} = vi.hoisted(() => ({game: {cookies: 100, UpgradesInStore: []}, ids: new Map()}));
vi.mock('../core/globals', () => ({Game: game, l: id => ids.get(id), PlaySound() {}}));
import {colorSpanByValue, updateNotation, reapplyLastKnownNotationFromCache} from './render';
const labelStyle = () => ({setProperty: vi.fn()});
afterEach(() => {vi.unstubAllGlobals(); ids.clear();});

it.each(['building','upgrade'])('repaints an unchanged %s rank after a store rebuild', type => {
  const node = {dataset:{cppHoverTracked:'1'},style:{removeProperty(){}},appendChild(){}};
  const item = {type,id:4,l:node};
  game.UpgradesInStore = [item]; ids.set('upgrade0',node);
  let span;
  vi.stubGlobal('document',{getElementById:()=>null,createElement:()=>span={style:labelStyle()}});
  const p = {calcWaitingTime:()=>'',notationCache:new Map(),colorRender:()=>'#abcdef',colorSpanByValue,insertAfter(){}};
  const metric = {score:1,rankOrder:1,normalizedPercent:100,rankPercentile:100};
  updateNotation.call(p,item,metric);
  updateNotation.call(p,item,metric);
  expect(span.innerHTML ?? span.textContent).toContain('100%');
  expect(span.style.color).toBe('#abcdef');
});

it.each(['building','upgrade'])('shows %s waits even without a recommendation score', type => {
  const node={dataset:{cppHoverTracked:'1'},style:{removeProperty(){}},addEventListener(){}};
  const span={style:labelStyle(),innerHTML:'',textContent:''};
  const item={type,id:4,l:node,getPrice:()=>1}; game.UpgradesInStore=[item]; ids.set('upgrade0',node);
  vi.stubGlobal('document',{getElementById:()=>span});
  const p={calcWaitingTime:()=> '1M',notationCache:new Map(),colorRender:()=> '#abcdef',colorSpanByValue};
  updateNotation.call(p,item,{score:0});
  expect(type==='upgrade' ? span.innerHTML : span.textContent).toContain('1M');
  expect(span.style.color).toBe('#fff');
  game.ObjectsById = type === 'building' ? [item] : [];
  game.UpgradesInStore = type === 'upgrade' ? [item] : [];
  node.classList = {contains:()=>false};
  span.style = labelStyle();
  reapplyLastKnownNotationFromCache.call(p);
  expect(span.style.color).toBe('#fff');
  expect(span.style.setProperty).toHaveBeenCalledWith('text-shadow', expect.stringContaining('#222'), 'important');
});

it.each(['building', 'upgrade'])('reuses the displayed %s color, retains legacy calls and failed-color retry', type => {
  const node = {dataset: {cppHoverTracked: '1'}, style: {removeProperty() {}}, addEventListener() {}};
  const span = {style: labelStyle(), innerHTML: '', textContent: ''};
  const item = {type, id: 4, l: node, getPrice: () => 1};
  game.UpgradesInStore = [item]; ids.set('upgrade0', node);
  vi.stubGlobal('document', {getElementById: () => span});
  const planner = {calcWaitingTime: () => '', notationCache: new Map(), colorRender: vi.fn(() => '#abcdef'), colorSpanByValue};
  const metric = {score: 1, rankPercentile: 100, rankOrder: 1, normalizedPercent: 100};
  updateNotation.call(planner, item, metric);
  expect(span.style.color).toBe('#abcdef');
  expect(span.style.setProperty).toHaveBeenCalledWith('text-shadow', expect.stringContaining('#262d35'), 'important');
  expect(planner.colorRender).toHaveBeenCalledTimes(1);
  colorSpanByValue.call(planner, span, 1);
  expect(planner.colorRender).toHaveBeenCalledTimes(2);
  planner.notationCache.clear(); planner.colorRender.mockClear();
  planner.colorRender.mockImplementationOnce(() => {throw Error('invalid color');});
  updateNotation.call(planner, item, metric);
  expect(span.style.color).toBe('#abcdef');
  expect(planner.colorRender).toHaveBeenCalledTimes(2);
});

it.each(['building', 'upgrade'])('preserves %s text nodes during color-only updates', type => {
  const node = {dataset: {cppHoverTracked: '1'}, style: {removeProperty() {}}, addEventListener() {}};
  const span = {style: labelStyle()}, writes = []; let text = '';
  Object.defineProperty(span, type === 'upgrade' ? 'innerHTML' : 'textContent', {
    get: () => text, set: value => {text = value; writes.push(value);},
  });
  const item = {type, id: 4, l: node, getPrice: () => 1};
  game.UpgradesInStore = [item]; ids.set('upgrade0', node);
  vi.stubGlobal('document', {getElementById: () => span});
  const planner = {calcWaitingTime: () => '', notationCache: new Map(),
    colorRender: vi.fn().mockReturnValueOnce('#aabbcc').mockReturnValue('#ddeeff'), colorSpanByValue};
  const metric = {score: 1, rankPercentile: 100, rankOrder: 1, normalizedPercent: 100};
  updateNotation.call(planner, item, metric);
  updateNotation.call(planner, item, metric);
  expect(writes).toHaveLength(1); expect(span.style.color).toBe('#ddeeff');
  updateNotation.call(planner, item, {...metric, normalizedPercent: 99});
  expect(writes).toHaveLength(2); expect(text).toContain('99%');
});
