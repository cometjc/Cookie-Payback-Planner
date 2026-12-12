import {afterEach, expect, it, vi} from "vitest";
const {game} = vi.hoisted(() => ({game:{}}));
vi.mock("../core/globals", () => ({Game:game,ensureCCSE:()=>globalThis.CCSE,PlaySound:vi.fn()}));
import {addOptionsMenu, installOptionsFocusGuard, toggleButton, updateButtonState} from "./options";
afterEach(() => vi.unstubAllGlobals());
it("uses the game's anchor styles while retaining toggle state and keyboard activation", () => {
  const menu=new EventTarget(), attributes={}, classes=new Set();
  vi.stubGlobal("document",{getElementById:()=>menu,createElement:tag=>({tagName:tag,style:{},dataset:{},appendChild(){},
    classList:{add(...names){names.forEach(name=>classes.add(name));},toggle:vi.fn()},
    setAttribute(key,value){attributes[key]=value;},})});
  const p={config:{autoBuy:false},getButtonID:key=>key,updateButtonState,markConfigDirty:vi.fn()};
  Object.assign(p,{sortingDiv:vi.fn(),autoBuyDiv:vi.fn(),bankingDiv:vi.fn(),intervalBoxDiv:vi.fn(),colorPickerDiv:vi.fn()});
  vi.stubGlobal("CCSE",{AppendCollapsibleOptionsMenu:vi.fn()});
  addOptionsMenu.call(p); addOptionsMenu.call(p);
  const button={...toggleButton.call(p,"autoBuy","Auto buy")};
  menu.closest=()=>button;
  const send=(type,key)=>menu.dispatchEvent(Object.assign(new Event(type),{key}));
  expect(button.tagName).toBe("a"); expect(classes.has("option")).toBe(true);
  expect(attributes.role).toBe("button"); expect(button.tabIndex).toBe(0); expect(attributes["aria-pressed"]).toBe("false");
  send("keydown","Enter"); expect(p.config.autoBuy).toBe(true);
  send("keydown"," "); expect(p.config.autoBuy).toBe(true);
  send("keyup"," "); expect(p.config.autoBuy).toBe(false);
  expect(attributes["aria-pressed"]).toBe("false"); expect(p.markConfigDirty).toHaveBeenCalledTimes(2);
  send("click"); expect(p.config.autoBuy).toBe(true);
  p.optionEvents.abort(); send("click"); expect(p.config.autoBuy).toBe(true);
});
it("renders the options without a Strategy engine section or search inputs", () => {
  const created=[];
  vi.stubGlobal("document",{getElementById:()=>null,createElement(tag) {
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
