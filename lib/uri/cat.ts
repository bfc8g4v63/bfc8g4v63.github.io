/* 會跑的貓咪：把滑鼠、點擊和捲動交給背景執行緒（cat-worker.ts），再把畫好的圖貼到畫面上。
   貓咪不接收點擊，不會擋到任何按鈕；瀏覽器太舊時就不放貓，網站其他部分照常。 */
import type {CatEvent,CatPicture,CatTick} from "./cat-worker";
export {CHOICES,DEFAULT_CAT,catPortrait} from "./cat-coats";
const clamp=(v:number,a:number,b:number)=>Math.min(b,Math.max(a,v));
export function createCat(color:string){
  const el=document.createElement("div"),stop=new AbortController();
  el.className="run-cat";el.setAttribute("aria-hidden","true");el.style.cssText="position:fixed;inset:0;z-index:1200;pointer-events:none;overflow:hidden;contain:strict";
  const layers=[0,1,2,3].map(()=>{const canvas=document.createElement("canvas");canvas.style.cssText="position:absolute;left:0;top:0;visibility:hidden;pointer-events:none";el.appendChild(canvas);return canvas;});
  document.body.appendChild(el);
  let worker:Worker|undefined,frame=0,redraw=()=>{};
  const destroy=()=>{stop.abort();cancelAnimationFrame(frame);worker?.terminate();el.remove();document.documentElement.classList.remove("has-cat");};
  const give={el,setColor(next:string){color=next;redraw();},destroy};
  try{worker=new Worker(new URL("./cat-worker.ts",import.meta.url),{type:"module"});}catch{el.dataset.ready="failed";return give;}
  const pens=layers.map(canvas=>canvas.getContext("bitmaprenderer"));
  const calm=matchMedia("(prefers-reduced-motion: reduce)"),mouse=matchMedia("(hover: hover) and (pointer: fine)"),corner=():[number,number]=>[72,innerHeight-34];
  let at=corner(),events:CatEvent[]=[],busy=false,jump=true,last=0,late=0,frames=0,quality=1,home:ReturnType<typeof setTimeout>|undefined,tap:ReturnType<typeof setTimeout>|undefined;
  const send=(seconds:number)=>{busy=true;const dpr=clamp(devicePixelRatio||1,1,2),tick:CatTick={color,seconds,at,width:innerWidth,height:innerHeight,size:innerWidth<700?.68:1,density:dpr*quality,dpr,still:calm.matches,jump:jump||calm.matches,events};events=[];jump=false;worker!.postMessage(tick);};
  /* 上一張畫好才要下一張；顯示卡太慢時降低畫質，不拖慢整頁 */
  const loop=(now:number)=>{frame=requestAnimationFrame(loop);if(busy)return;const passed=(now-last)/1000;last=now;if(!(passed>0))return;
    if(passed<.2){late+=(passed-late)*.04;if(++frames>90&&late>.026&&quality>.4){quality*=.75;frames=0;}}send(passed);};
  /* 減少動態：貓咪只坐在角落，不追也不跑 */
  const begin=()=>{cancelAnimationFrame(frame);if(calm.matches){at=corner();events=[];send(0);}else{last=performance.now();frame=requestAnimationFrame(loop);}};
  worker.onerror=()=>{el.dataset.ready="failed";};
  worker.onmessage=({data}:MessageEvent<CatPicture|"ready"|"failed">)=>{
    if(data==="failed"){el.dataset.ready="failed";return;}
    if(data==="ready"){el.dataset.ready="true";document.documentElement.classList.add("has-cat");redraw=()=>{if(calm.matches)begin();};begin();return;}
    busy=false;
    [0,1].forEach(i=>{const one=data[i];if(one&&!one.cat)return;[one?.cat,one?.fuss].forEach((picture,j)=>{const canvas=layers[i+j*2];canvas.style.visibility=picture?"visible":"hidden";if(!picture)return;
      canvas.style.width=picture.bitmap.width/picture.k+"px";canvas.style.height=picture.bitmap.height/picture.k+"px";canvas.style.transform=`translate(${picture.x}px,${picture.y}px)`;pens[i+j*2]?.transferFromImageBitmap(picture.bitmap);});});
    el.dataset.cats=JSON.stringify(data.map(({clip,x,y,left,right})=>({clip,x,y,left,right})));el.dataset.clip=data[0].clip;el.dataset.x=String(data[0].x);el.dataset.y=String(data[0].y);};
  const on=(type:string,run:(e:PointerEvent)=>void)=>window.addEventListener(type,run as EventListener,{passive:true,capture:true,signal:stop.signal});
  const tell=(event:CatEvent)=>{if(!calm.matches&&el.dataset.ready==="true"&&events.length<60)events.push(event);};
  on("pointermove",e=>{if(e.pointerType!=="mouse"||calm.matches)return;at=[e.clientX,e.clientY];tell(["move",e.clientX,e.clientY,performance.now()/1000]);});
  on("pointerdown",e=>{if(e.pointerType==="mouse"&&!calm.matches){at=[e.clientX,e.clientY];tell(["press"]);}});
  on("pointerup",e=>{if(e.pointerType==="mouse")tell(["release"]);});on("pointercancel",()=>tell(["release"]));on("blur",()=>tell(["release"]));
  /* 觸控：點哪裡就跑到哪裡拍一下，五秒後回角落睡覺；輸入文字和對話框裡不打擾 */
  on("click",e=>{if(calm.matches||mouse.matches&&e.pointerType==="mouse"||!(e.clientX||e.clientY)||(e.target as Element).closest?.("input,textarea,select,.uri-modal"))return;
    at=[clamp(e.clientX,20,innerWidth-20),clamp(e.clientY,40,innerHeight-10)];clearTimeout(home);clearTimeout(tap);tap=setTimeout(()=>{tell(["press"]);tap=setTimeout(()=>tell(["release"]),110);},420);home=setTimeout(()=>{at=corner();},5000);});
  on("scroll",()=>{if(mouse.matches)tell(["scroll"]);});
  on("resize",()=>{if(calm.matches)redraw();else if(!mouse.matches)at=corner();});
  calm.addEventListener("change",()=>{if(el.dataset.ready==="true")begin();},{signal:stop.signal});
  stop.signal.addEventListener("abort",()=>{clearTimeout(home);clearTimeout(tap);});
  return give;
}
