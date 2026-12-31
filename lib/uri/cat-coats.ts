/* 貓咪花色。base 是以哪隻貓為底（0 黑貓、1 橘貓），頭像在 public/uri-cats/。
   梨子和花花照著照片調色：patches 是一塊塊的毛色，part 0 頭、1 身體、2 腳、3 尾巴；size 有第四個數字時只畫一邊。 */
export type Patch={part:0|1|2|3;at:number[];size:number[];color:number[]};
export type Taste={fur?:number[];marks?:number[];eyes?:number[];border?:number[];pattern?:"plain"|"tabby"|"socks";ears?:number;tail?:number;
  patches?:Patch[];lines?:number[];tailShape?:number[]};
const rgb=(hex:number)=>[hex>>16&255,hex>>8&255,hex&255].map(x=>x/255);
const on=(part:Patch["part"],hex:number,at:number[],size:number[]):Patch=>({part,at,size,color:rgb(hex)}),from=(part:Patch["part"],hex:number,start:number)=>on(part,hex,[start,0,0],[1,1,1]);
const PINK=0xe79a94,CREAM=0xf3d9b0,ORANGE=0xe39a4c,BLACK=0x2c2320;
/* 梨子：金橘色虎斑、淺色嘴邊和胸口、粉紅鼻子、短短的尾巴 */
const pear:Taste={fur:rgb(0xd9954c),marks:rgb(0xa45f24),eyes:rgb(0xb59a45),lines:rgb(0x4a2a12),pattern:"tabby",tail:.4,tailShape:[.125,.105,.7,.03],patches:[
  on(0,CREAM,[.36,0,-.22],[.22,.25,.17]),on(0,0xf0b8a0,[.12,.345,.56],[.13,.1,.2]),on(1,CREAM,[.56,0,-.2],[.3,.24,.34]),on(0,PINK,[.46,0,-.085],[.1,.06,.042]),from(3,0xe9bf85,.72)]};
/* 花花：白底三花，一邊臉是橘色，頭頂和背上有黑、橘兩色，鼻子下有橘色小鬍子 */
const flower:Taste={fur:rgb(0xf7f3ee),eyes:rgb(0xa9b45c),lines:rgb(0x3a2c26),border:rgb(0xcbbfb5),pattern:"plain",ears:1.12,patches:[
  on(1,ORANGE,[0,-.06,.2],[.62,.6,.33]),on(1,BLACK,[.27,.16,.27],[.17,.4,.3,1]),on(1,BLACK,[-.36,-.12,.22],[.2,.42,.32,1]),from(3,BLACK,.06),from(3,0xa8662c,.62),
  on(0,ORANGE,[-.02,.36,.56],[.36,.24,.4]),on(0,ORANGE,[.1,-.46,.16],[.46,.27,.36,1]),on(0,BLACK,[-.16,.02,.42],[.32,.25,.18,1]),on(0,BLACK,[-.16,.42,.55],[.16,.2,.42,1]),
  on(0,0xf0bfa6,[.13,.36,.6],[.13,.1,.23]),on(0,ORANGE,[.4,.105,-.205],[.12,.075,.042]),on(0,PINK,[.46,0,-.085],[.1,.06,.042])]};
export const CATS:Record<string,[name:string,base:number,taste:Taste]>={
  black:["黑貓",0,{}],
  orange:["橘貓",1,{}],
  white:["白貓",0,{fur:rgb(0xf5f2ec),eyes:rgb(0x59b7ff),border:rgb(0x2b3138)}],
  grey:["灰貓",1,{fur:rgb(0x8a9099),marks:rgb(0x565c66),eyes:rgb(0xe2b546)}],
  latte:["奶茶貓",0,{fur:rgb(0xead6b8),pattern:"socks",marks:rgb(0x5a4436),eyes:rgb(0x59b7ff)}],
  pink:["粉紅貓",1,{fur:rgb(0xf3a6c0),marks:rgb(0xd9789b),eyes:rgb(0xf7f2e6)}],
};
/* 一起出門的貓：第一隻待在游標右邊，第二隻在左邊 */
export const COATS:Record<string,[base:number,taste:Taste]>={pear:[1,pear],flower:[0,flower],...Object.fromEntries(Object.entries(CATS).map(([key,[,base,taste]])=>[key,[base,taste]]))};
export const PAIR="pair";
export const CHOICES:Record<string,[name:string,coats:string[]]>={[PAIR]:["梨子和花花",["pear","flower"]],...Object.fromEntries(Object.entries(CATS).map(([key,[name]])=>[key,[name,[key]]]))};
export const DEFAULT_CAT=PAIR;
export const catPortrait=(color:string)=>`/uri-cats/${color}.webp`;
