/* 貓咪花色。名稱、以哪隻貓為底（0 黑貓、1 橘貓）、換上的顏色；頭像在 public/uri-cats/。 */
export type Taste={fur?:number[];marks?:number[];eyes?:number[];border?:number[];pattern?:"plain"|"tabby"|"socks"};
const rgb=(hex:number)=>[hex>>16&255,hex>>8&255,hex&255].map(x=>x/255);
export const CATS:Record<string,[name:string,base:number,taste:Taste]>={
  black:["黑貓",0,{}],
  orange:["橘貓",1,{}],
  white:["白貓",0,{fur:rgb(0xf5f2ec),eyes:rgb(0x59b7ff),border:rgb(0x2b3138)}],
  grey:["灰貓",1,{fur:rgb(0x8a9099),marks:rgb(0x565c66),eyes:rgb(0xe2b546)}],
  latte:["奶茶貓",0,{fur:rgb(0xead6b8),pattern:"socks",marks:rgb(0x5a4436),eyes:rgb(0x59b7ff)}],
  pink:["粉紅貓",1,{fur:rgb(0xf3a6c0),marks:rgb(0xd9789b),eyes:rgb(0xf7f2e6)}],
};
export const DEFAULT_CAT="black";
export const catPortrait=(color:string)=>`/uri-cats/${color}.webp`;
