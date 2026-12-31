/* 貓咪的動作與繪圖都在背景執行緒，編譯著色器時不會卡住頁面。
   引擎是 Purrsor（MIT，© 2026 Leolty，見 purrsor/LICENSE），原樣放在 purrsor/。 */
import * as purrsor from "./purrsor/cat.js";
import {CATS,DEFAULT_CAT,type Taste} from "./cat-coats";
type Point=[number,number];
type Box={x:number;y:number;width:number;height:number};
type Pet={id:string};
type Frame={pose:number[];heading:number;pet:Pet;spinner:number|null};
type Engine={
  pets:Pet[];clips:Record<string,{duration:number}>;restHeading:number;
  dressed:(pet:Pet,taste:Taste)=>Pet;pose:(pet:Pet,clip:string,at:number)=>number[];
  hasEffect:(clip:string,at:number)=>boolean;effectBounds:(clip:string)=>[number,number,number,number];
  drawEffects:(c:OffscreenCanvasRenderingContext2D,clip:string,at:number,frame:Frame,options?:{area?:number[]})=>void;
  Cat:new(at:Point,pet:Pet)=>{size:number;calm:boolean;yard:{min:Point;max:Point}|null;scale:number;position:Point;box:Box;frame:Frame;clip:string;progress:number;isAsleep:boolean;dress:(pet:Pet)=>void;handle:(event:string,detail?:string)=>void;step:(seconds:number,at:Point)=>void;jump:(at:Point)=>void;takeCues:()=>string[]};
  Painter:new(canvas:OffscreenCanvas)=>{gl:WebGL2RenderingContext;ready:()=>Promise<unknown>;draw:(frame:Frame,density:number,origin:Point,area:number[])=>void};
  PlayDetector:new()=>{moved:(at:Point,seconds:number)=>string|null};
};
export type CatEvent=["move",number,number,number]|["press"|"release"|"scroll"];
export type CatTick={color:string;seconds:number;at:Point;width:number;height:number;size:number;density:number;dpr:number;still:boolean;jump:boolean;events:CatEvent[]};
type Picture={bitmap:ImageBitmap;x:number;y:number;k:number};
export type CatPicture={cat?:Picture;fuss?:Picture;clip:string;x:number;y:number};
const engine=purrsor as unknown as Engine,scope=self as unknown as {onmessage:((e:MessageEvent<CatTick>)=>void)|null;postMessage:(data:CatPicture|"ready"|"failed",transfer?:Transferable[])=>void};
const dress=(color:string)=>{const [,base,taste]=CATS[color]||CATS[DEFAULT_CAT];return engine.dressed(engine.pets[base],taste);};
const board=new OffscreenCanvas(1,1),fuss=new OffscreenCanvas(1,1);
async function start(){
  const painter=new engine.Painter(board);await painter.ready();
  const fussing=fuss.getContext("2d")!,cat=new engine.Cat([72,600],dress(DEFAULT_CAT)),plays=new engine.PlayDetector();let color="",drawn=0;
  /* 圖片擺在整數像素上，零頭留給繪圖，慢慢走時才不會抖 */
  const fit=(c:OffscreenCanvas,x:number,y:number,w:number,h:number,k:number)=>{const W=Math.ceil(w*k)+2,H=Math.ceil(h*k)+2;if(c.width!==W)c.width=W;if(c.height!==H)c.height=H;const left=Math.floor(x*k),top=Math.floor(y*k);return{x:left/k,y:top/k,k,dx:x*k-left,dy:y*k-top};};
  scope.onmessage=({data:t})=>{
    if(t.color!==color){color=t.color;cat.dress(dress(color));}
    cat.size=t.size;cat.calm=t.still;cat.yard={min:[0,0],max:[t.width,t.height]};
    if(t.jump)cat.jump(t.at);
    for(const e of t.events)if(e[0]==="move"){const play=plays.moved([e[1],e[2]],e[3]);if(play)cat.handle(play);}else cat.handle(e[0],e[0]==="press"?"left":undefined);
    if(t.still){cat.handle("perform","sit");cat.step(.016,t.at);cat.step(.1,t.at);}else cat.step(Math.min(t.seconds,.1),t.at);
    cat.takeCues();
    const [gx,gy]=cat.position,s=cat.scale,{clip,progress}=cat,out:CatPicture={clip,x:Math.round(gx),y:Math.round(gy)},moved:Transferable[]=[];
    /* 睡著後隔一格才重畫，省電 */
    if(!(cat.isAsleep&&drawn++%2)){
      const {x,y,width,height}=cat.box,p=fit(board,gx+x*s,gy+y*s,width*s,height*s,t.density);
      painter.draw(cat.frame,s*p.k,[p.dx-x*s*p.k,p.dy-y*s*p.k],[0,0,board.width,board.height]);
      out.cat={bitmap:board.transferToImageBitmap(),x:p.x,y:p.y,k:p.k};moved.push(out.cat.bitmap);
      if(engine.hasEffect(clip,progress)){
        const [ex,ey,w,h]=engine.effectBounds(clip),q=fit(fuss,gx+ex*s,gy+ey*s,w*s,h*s,t.dpr);
        fussing.setTransform(1,0,0,1,0,0);fussing.clearRect(0,0,fuss.width,fuss.height);fussing.setTransform(s*q.k,0,0,s*q.k,q.dx-ex*s*q.k,q.dy-ey*s*q.k);
        engine.drawEffects(fussing,clip,progress,cat.frame,{area:[-gx/s,-gy/s,(t.width-gx)/s,(t.height-gy)/s]});
        out.fuss={bitmap:fuss.transferToImageBitmap(),x:q.x,y:q.y,k:q.k};moved.push(out.fuss.bitmap);}
    }
    scope.postMessage(out,moved);};
  scope.postMessage("ready");
}
start().catch(()=>scope.postMessage("failed"));
