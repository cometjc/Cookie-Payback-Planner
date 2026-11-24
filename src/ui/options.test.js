import {afterEach, expect, it, vi} from "vitest";
const {game} = vi.hoisted(() => ({game:{}}));
vi.mock("../core/globals", () => ({Game:game,ensureCCSE:()=>globalThis.CCSE}));
import {addOptionsMenu, installOptionsFocusGuard} from "./options";
afterEach(() => vi.unstubAllGlobals());
it("renders the options without a Strategy engine section or search inputs", () => {
  const created=[];
  vi.stubGlobal("document",{createElement(tag) {
    const node={tagName:tag,children:[],classList:{add(){}},appendChild(child){this.children.push(child);}};
    created.push(node); return node;
  }});
  const append=vi.fn(); vi.stubGlobal("CCSE",{AppendCollapsibleOptionsMenu:append});
  const p={displayname:"CPP", config:{}, sortingDiv:()=>({}),autoBuyDiv:()=>({}),
    bankingDiv:()=>({}),intervalBoxDiv:()=>({}),colorPickerDiv:()=>({})};
  addOptionsMenu.call(p);
  expect(append).toHaveBeenCalledOnce();
  expect(created.some(node=>["select","input"].includes(node.tagName))).toBe(false);
  expect(created.map(node=>node.textContent||"").join(" ")).not.toContain("Strategy engine");
});

it("pauses native preferences rebuilds only while an input inside the menu has focus", () => {
  const focused={matches:vi.fn(()=>true)}; let inside=true;
  const menu={contains:element=>inside&&element===focused};
  vi.stubGlobal("document",{activeElement:focused,getElementById:()=>menu});
  const original=vi.fn(function(value){expect(this).toBe(game);return value;});
  Object.assign(game,{onMenu:"prefs",UpdateMenu:original});
  const stop=installOptionsFocusGuard();
  expect(game.UpdateMenu("refresh")).toBeUndefined(); expect(original).not.toHaveBeenCalled();
  expect(() => addOptionsMenu.call({})).not.toThrow(); // A direct mod-menu refresh also leaves the input intact.
  document.activeElement=null;
  expect(game.UpdateMenu("after blur")).toBe("after blur");
  document.activeElement=focused; game.onMenu="stats";
  expect(game.UpdateMenu("navigation")).toBe("navigation");
  game.onMenu="prefs"; inside=false;
  expect(game.UpdateMenu("outside menu")).toBe("outside menu");
  stop(); expect(game.UpdateMenu).toBe(original);
});
it("does not block buttons and leaves later mod wrappers installed on disposal", () => {
  vi.stubGlobal("document",{activeElement:{matches:()=>false},getElementById:()=>({contains:()=>true})});
  const original=vi.fn(); Object.assign(game,{onMenu:"prefs",UpdateMenu:original});
  const stop=installOptionsFocusGuard(); const guarded=game.UpdateMenu;
  game.UpdateMenu(); expect(original).toHaveBeenCalledOnce();
  const later=vi.fn((...args)=>guarded.apply(game,args)); game.UpdateMenu=later;
  document.activeElement.matches=()=>true; stop();
  game.UpdateMenu(); expect(game.UpdateMenu).toBe(later); expect(original).toHaveBeenCalledTimes(2);
});
