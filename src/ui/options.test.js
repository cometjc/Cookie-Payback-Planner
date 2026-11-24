import {afterEach, expect, it, vi} from "vitest";
import {addOptionsMenu} from "./options";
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
