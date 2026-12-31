/* 把 cat-coats.ts 的花色變成 Purrsor 引擎的貓 */
import * as purrsor from "./purrsor/cat.js";
import {COATS,type Patch,type Taste} from "./cat-coats";
export type Pet={id:string;look:{patches:Patch[];eyes:{lines:number[]}};build:{skull:number[];tail:number[]}};
const {pets,dressed}=purrsor as unknown as {pets:Pet[];dressed:(pet:Pet,taste:Taste)=>Pet};
export function catPet(color:string):Pet{
  const [base,taste]=COATS[color]||COATS.black,pet=dressed(pets[base],taste);
  if(taste.patches){pet.look.patches=taste.patches;pet.build.skull=[...pet.build.skull,1];}
  if(taste.lines)pet.look.eyes.lines=taste.lines;
  if(taste.tailShape)pet.build.tail=taste.tailShape;
  return pet;
}
