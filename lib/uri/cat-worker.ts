/* 貓咪的動作與繪圖都在背景執行緒，編譯著色器時不會卡住頁面。
   引擎是 Purrsor（MIT，© 2026 Leolty，見 purrsor/LICENSE），放在 purrsor/，改過的地方寫在檔案開頭。 */
import * as purrsor from "./purrsor/cat.js";
import {Pair,type Point,type Reach,type Runner} from "./cat-pair";
import {catPets,type Pet} from "./cat-pet";
type Box={x:number;y:number;width:number;height:number};
type Frame={pose:number[];heading:number;pet:Pet;spinner:number|null};
type Engine={
  hasEffect:(clip:string,at:number)=>boolean;effectBounds:(clip:string)=>[number,number,number,number];
  drawEffects:(c:OffscreenCanvasRenderingContext2D,clip:string,at:number,frame:Frame,options?:{area?:number[]})=>void;
  Silhouette:new(frame:Frame)=>{reach:(x:number,y:number)=>number};
  Cat:new(at:Point,pet:Pet)=>Runner&{size:number;prefers:number;calm:boolean;yard:{min:Point;max:Point}|null;box:Box;frame:Frame;clip:string;progress:number;isAsleep:boolean;handle:(event:string,detail?:string)=>void;takeCues:()=>string[]};
  Painter:new(canvas:OffscreenCanvas)=>{gl:WebGL2RenderingContext;ready:()=>Promise<unknown>;draw:(frame:Frame,density:number,origin:Point,area:number[])=>void};
  PlayDetector:new()=>{moved:(at:Point,seconds:number)=>string|null};
};
export type CatEvent=["move",number,number,number]|["press"|"release"|"scroll"];
export type CatTick={seconds:number;at:Point;width:number;height:number;size:number;density:number;dpr:number;still:boolean;jump:boolean;events:CatEvent[]};
type Picture={bitmap:ImageBitmap;x:number;y:number;k:number};
export type CatPicture={cat?:Picture;fuss?:Picture;clip:string;x:number;y:number;left:number;right:number}[];
const engine=purrsor as unknown as Engine,scope=self as unknown as {onmessage:((e:MessageEvent<CatTick>)=>void)|null;postMessage:(data:CatPicture|"ready"|"failed",transfer?:Transferable[])=>void};
type Cat=InstanceType<Engine["Cat"]>;
const board=new OffscreenCanvas(1,1),fuss=new OffscreenCanvas(1,1);
async function start(){
  const painter=new engine.Painter(board);await painter.ready();
  const fussing=fuss.getContext("2d")!,plays=new engine.PlayDetector();let drawn=0;
  /* 圖片擺在整數像素上，零頭留給繪圖，慢慢走時才不會抖 */
  const fit=(c:OffscreenCanvas,x:number,y:number,w:number,h:number,k:number)=>{const W=Math.ceil(w*k)+2,H=Math.ceil(h*k)+2;if(c.width!==W)c.width=W;if(c.height!==H)c.height=H;const left=Math.floor(x*k),top=Math.floor(y*k);return{x:left/k,y:top/k,k,dx:x*k-left,dy:y*k-top};};
  const reachOf=(cat:Runner):Reach=>{const outline=new engine.Silhouette((cat as Cat).frame),s=cat.scale;return{left:outline.reach(-1,0)*s,right:outline.reach(1,0)*s};};
  /* 梨子在游標右邊，花花在左邊 */
  const cats=catPets().map((pet,i)=>{const cat=new engine.Cat([72,600],pet);cat.prefers=1-i*2;return cat;}),pair=new Pair(cats as [Cat,Cat],reachOf);
  scope.onmessage=({data:t})=>{
    const events=t.events.map(e=>{if(e[0]!=="move")return e[0];return plays.moved([e[1],e[2]],e[3]);});
    const step=(seconds:number)=>pair.step(seconds,t.at,t.width);
    cats.forEach((cat,i)=>{cat.size=t.size;cat.calm=t.still;cat.yard={min:[0,0],max:[t.width,t.height]};
      if(!t.jump)for(const e of events)if(e)cat.handle(e,e==="press"?i?"right":"left":undefined);});
    if(t.jump)pair.jump(t.at,t.width);
    if(t.still){cats.forEach(cat=>cat.handle("perform","sit"));step(.016);step(.1);}else step(Math.min(t.seconds,.1));
    cats.forEach(cat=>cat.takeCues());
    const {xs,reach}=pair.places(t.width);
    const moved:Transferable[]=[],asleep=cats.every(cat=>cat.isAsleep),skip=asleep&&drawn++%2;
    const out:CatPicture=cats.map((cat,i)=>{
      const gx=xs[i],gy=cat.position[1],s=cat.scale,{clip,progress}=cat,one:CatPicture[number]={clip,x:Math.round(gx),y:Math.round(gy),left:Math.round(gx-reach[i].left),right:Math.round(gx+reach[i].right)};
      /* 睡著後隔一格才重畫，省電 */
      if(skip)return one;
      const {x,y,width,height}=cat.box,p=fit(board,gx+x*s,gy+y*s,width*s,height*s,t.density);
      painter.draw(cat.frame,s*p.k,[p.dx-x*s*p.k,p.dy-y*s*p.k],[0,0,board.width,board.height]);
      one.cat={bitmap:board.transferToImageBitmap(),x:p.x,y:p.y,k:p.k};moved.push(one.cat.bitmap);
      if(engine.hasEffect(clip,progress)){
        const [ex,ey,w,h]=engine.effectBounds(clip),q=fit(fuss,gx+ex*s,gy+ey*s,w*s,h*s,t.dpr);
        fussing.setTransform(1,0,0,1,0,0);fussing.clearRect(0,0,fuss.width,fuss.height);fussing.setTransform(s*q.k,0,0,s*q.k,q.dx-ex*s*q.k,q.dy-ey*s*q.k);
        engine.drawEffects(fussing,clip,progress,cat.frame,{area:[-gx/s,-gy/s,(t.width-gx)/s,(t.height-gy)/s]});
        one.fuss={bitmap:fuss.transferToImageBitmap(),x:q.x,y:q.y,k:q.k};moved.push(one.fuss.bitmap);}
      return one;});
    scope.postMessage(out,moved);};
  scope.postMessage("ready");
}
start().catch(()=>scope.postMessage("failed"));
