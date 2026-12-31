import {animate} from "motion";
/* 우리相簿特效：彈簧動畫由 Motion 負責。使用者開啟「減少動態」時，會直接跳到結果。 */
type Pose={x:number;y:number;r:number;s:number;o:number};
type Key=keyof Pose;
type Go={k?:number;d?:number;v?:Partial<Pose>};
export type Mover=Pose&{paint:()=>void;stop:()=>void;to:(goal:Partial<Pose>,go?:Go)=>Promise<void>};
export const calm=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
export const clamp=(v:number,a:number,b:number)=>Math.min(b,Math.max(a,v));
export const wait=(ms:number)=>calm()?Promise.resolve():new Promise<void>(r=>setTimeout(r,ms));
export function bag(){const c=new AbortController();return{on:<K extends keyof HTMLElementEventMap>(t:HTMLElement|Window,n:K,f:(e:HTMLElementEventMap[K])=>void,o:AddEventListenerOptions={})=>t.addEventListener(n,f as EventListener,{...o,signal:c.signal}),off:()=>c.abort()};}

/* 每個數值各跑一條 Motion 彈簧，從目前位置出發，隨時可以被手指接住 */
export function mover(el:HTMLElement,init:Partial<Pose>={}):Mover{
  const run:Partial<Record<Key,()=>void>>={};
  const end=(p:Key)=>{const stop=run[p];delete run[p];stop?.();};
  const m:Mover={x:0,y:0,r:0,s:1,o:1,...init,
    paint(){el.style.transform=`translate(${m.x}px,${m.y}px) rotate(${m.r}deg) scale(${m.s})`;el.style.opacity=String(m.o);},
    stop(){(Object.keys(run) as Key[]).forEach(end);},
    async to(goal,{k=260,d=24,v={}}={}){
      if(calm()){m.stop();Object.assign(m,goal);m.paint();return;}
      await Promise.all((Object.entries(goal) as [Key,number][]).map(([p,target])=>{end(p);return new Promise<void>(done=>{
        const fine=p==="s"||p==="o",spring=animate(m[p],target,{type:"spring",stiffness:k,damping:d,velocity:v[p]||0,restDelta:fine?.003:.4,restSpeed:fine?.06:8,
          onUpdate:value=>{m[p]=value;m.paint();},onComplete:()=>{m[p]=target;m.paint();delete run[p];done();}});
        run[p]=()=>{spring.stop();done();};});}));}};
  m.paint();return m;}
/* 放開瞬間的速度：手指停住超過 50ms 就算沒有速度 */
export function tracker(){let l={t:0,x:0,y:0,vx:0,vy:0};return{add(e:PointerEvent){const t=performance.now(),dt=Math.max(t-l.t,8);l={t,x:e.clientX,y:e.clientY,vx:l.t?(e.clientX-l.x)/dt*1000:0,vy:l.t?(e.clientY-l.y)/dt*1000:0}},get:()=>performance.now()-l.t>50?{x:0,y:0}:{x:clamp(l.vx,-3000,3000),y:clamp(l.vy,-3000,3000)}}}

export function burst(x:number,y:number,{n=22,dist=130,size=9,len=size}:{n?:number;dist?:number;size?:number;len?:number}={}){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;const cols=['#c1efe1','#ffd88a','#ff9aa8','#b9a5ff','#fff'];
  for(let i=0;i<n;i++){const b=document.createElement('i'),line=len>size,a=i/n*360+(line?0:Math.random()*20),r=dist*(line?1:.5+Math.random()*.6);b.className='fx-bit';b.setAttribute('aria-hidden','true');b.style.cssText=`position:fixed;left:0;top:0;z-index:1100;pointer-events:none;border-radius:9px;width:${len}px;height:${size}px;background:${cols[i%5]}`;document.body.appendChild(b);
    const at=(q:number,s:number)=>`translate(${x-len/2}px,${y-size/2}px) rotate(${a}deg) translateX(${q}px) scale(${s})`;
    b.animate([{transform:at(dist*.15,1),opacity:1},{transform:at(r,.2),opacity:0}],{duration:line?420:750,easing:'cubic-bezier(.23,1,.32,1)'}).onfinish=()=>b.remove()}}

/* 合併：放開時手上的照片縮進目標相簿；伺服器確認合併後，封面彈一下並迸出光點 */
const spot=(card:HTMLElement)=>card.querySelector<HTMLElement>(".entry-cover,.memory-photo-placeholder")||card;
export function swallowGhost(ghost:HTMLElement,target:HTMLElement){const a=ghost.getBoundingClientRect(),b=spot(target).getBoundingClientRect(),m=mover(ghost,{x:a.left,y:a.top});
  void Promise.race([m.to({x:b.left+b.width/2-a.width/2,y:b.top+b.height/2-a.height/2,s:.1,r:200,o:.2},{k:210,d:28}),wait(320)]).then(()=>{m.stop();ghost.remove();});}
export function celebrateMerge(card:HTMLElement|null){if(!card)return;const el=spot(card),b=el.getBoundingClientRect(),m=mover(el,{s:calm()?1:1.12});burst(b.left+b.width/2,b.top+b.height/2);void m.to({s:1},{k:380,d:12}).then(()=>{el.style.transform=el.style.opacity="";});}

/* 網站既有的相簿檢視器用：照片從縮圖長大、縮回縮圖、往下拖曳關閉 */
const fit=(img:HTMLElement,thumb:HTMLElement)=>{const a=img.getBoundingClientRect(),b=thumb.getBoundingClientRect();return{x:b.left+b.width/2-a.left-a.width/2,y:b.top+b.height/2-a.top-a.height/2,s:Math.max(b.width/a.width,b.height/a.height)};};
const clear=(el:HTMLElement)=>{el.style.transform=el.style.opacity="";};
export async function growFrom(img:HTMLImageElement,thumb:HTMLElement){if(calm())return;
  if(!img.complete)await Promise.race([img.decode().catch(()=>{}),wait(400)]);if(!img.isConnected||!img.offsetWidth)return;
  const m=mover(img,fit(img,thumb));await m.to({x:0,y:0,s:1},{k:230,d:25});if(img.isConnected)clear(img);}
export async function shrinkTo(img:HTMLElement|null,thumb:HTMLElement|null,viewer:HTMLElement){if(calm()||!img?.offsetWidth)return;
  const now=new DOMMatrix(getComputedStyle(img).transform);clear(img);viewer.animate([{backgroundColor:"transparent"}],{duration:220,fill:"forwards",easing:"ease-out"});
  viewer.querySelectorAll<HTMLElement>(".album-viewer-head,.album-filmstrip,.viewer-arrow").forEach(e=>e.animate([{opacity:0}],{duration:120,fill:"forwards"}));
  const goal=thumb?fit(img,thumb):{x:0,y:innerHeight*.4,s:.6},m=mover(img,{x:now.e,y:now.f,s:now.a||1});
  await Promise.race([m.to({...goal,...(thumb?{}:{o:0})},{k:300,d:32}),wait(420)]);m.stop();}
export function pullDown(stage:HTMLElement,image:()=>HTMLElement|null,close:()=>void){const{on,off}=bag();let g:{id:number;x:number;y:number;live:boolean;m:Mover|null;v:ReturnType<typeof tracker>}|null=null,fingers=0;
  /* 雙指放大後交還給瀏覽器平移，沒放大時才由我們接手直向拖曳 */
  const zoomed=()=>(window.visualViewport?.scale||1)>1.02,mode=()=>{stage.style.touchAction=zoomed()?"auto":"pinch-zoom";};mode();window.visualViewport?.addEventListener("resize",mode);
  on(stage,"pointerdown",e=>{fingers++;if(fingers>1){const m=g?.m;g=null;void m?.to({x:0,y:0,s:1});return;}if(e.button||zoomed()||(e.target as Element).closest("button"))return;g={id:e.pointerId,x:e.clientX,y:e.clientY,live:false,m:null,v:tracker()};g.v.add(e);if(e.pointerType==="mouse")e.preventDefault();});
  on(window,"pointermove",e=>{if(g?.id!==e.pointerId)return;g.v.add(e);const dx=e.clientX-g.x,dy=e.clientY-g.y;if(!g.live){if(Math.hypot(dx,dy)<10)return;const img=image();if(!img||dy<Math.abs(dx)){g=null;return;}g.live=true;g.m=mover(img);}
    const m=g.m!;m.x=dx;m.y=Math.max(dy,dy*.2);m.s=1-Math.min(.35,Math.max(0,dy)/1000);m.paint();});
  const up=(e:PointerEvent)=>{fingers=Math.max(0,fingers-1);if(g?.id!==e.pointerId)return;const{m,live,v,y}=g;g=null;if(!live||!m)return;const q=v.get();if(e.type==="pointerup"&&(e.clientY-y>110||q.y>700))close();else void m.to({x:0,y:0,s:1},{k:320,d:28,v:q}).then(()=>{const img=image();if(img&&!g)clear(img);});};
  on(window,"pointerup",up);on(window,"pointercancel",up);
  return{destroy(){off();window.visualViewport?.removeEventListener("resize",mode);stage.style.touchAction="";g?.m?.stop();}};}
