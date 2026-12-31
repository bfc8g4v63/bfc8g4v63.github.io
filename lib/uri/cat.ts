/* 會跑的貓咪。貓圖與動作表來自 oneko.js（MIT，© 2022 adryd，https://github.com/adryd325/oneko.js，授權全文見 LICENSE-oneko.txt）。
   換色、觸控、閒置行為與移動方式為本專案改寫。貓咪不接收點擊，不會擋到任何按鈕。 */
const SHEET='data:image/gif;base64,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';
export const CATS:Record<string,[name:string,fur:string,line:string]>={white:['白貓','#ffffff','#15202b'],orange:['橘貓','#f5a04c','#4a2410'],black:['黑貓','#2b2d3a','#d9e6ea'],grey:['灰貓','#9fb0bd','#1d2933'],latte:['奶茶貓','#dcb993','#46301f'],pink:['粉紅貓','#ffb3c7','#5c2338']};
const S:Record<string,[number,number][]>={idle:[[3,3]],alert:[[7,3]],scratchSelf:[[5,0],[6,0],[7,0]],wallN:[[0,0],[0,1]],wallS:[[7,1],[6,2]],wallE:[[2,2],[2,3]],wallW:[[4,0],[4,1]],tired:[[3,2]],sleep:[[2,0],[2,1]],
N:[[1,2],[1,3]],NE:[[0,2],[0,3]],E:[[3,0],[3,1]],SE:[[5,1],[5,2]],S:[[6,3],[7,2]],SW:[[5,3],[6,1]],W:[[4,2],[4,3]],NW:[[1,0],[1,1]]};
const cache:Record<string,string>={};let sheet:Promise<HTMLImageElement>|undefined;
const rgb=(h:string)=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
/* 原圖只有黑、白、透明：白色換成毛色，黑色換成線條色 */
export async function catSheet(color:string){
  if(cache[color])return cache[color];
  sheet??=new Promise<HTMLImageElement>((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=SHEET});
  const img=await sheet,c=document.createElement('canvas'),x=c.getContext('2d')!;c.width=256;c.height=128;x.drawImage(img,0,0);
  const d=x.getImageData(0,0,256,128),[,fur,line]=CATS[color]||CATS.white,f=rgb(fur),l=rgb(line);
  for(let i=0;i<d.data.length;i+=4)if(d.data[i+3])d.data.set(d.data[i]>127?f:l,i);
  x.putImageData(d,0,0);return cache[color]=c.toDataURL()}

/* createCat({color}) → {setColor, destroy}
   滑鼠：追著游標跑。觸控：跑到點的位置，5 秒後回左下角睡覺。減少動態：只坐在角落。 */
export function createCat({color='white',parent=document.body}={}){
  const calm=matchMedia('(prefers-reduced-motion: reduce)'),coarse=!matchMedia('(hover: hover) and (pointer: fine)').matches,z=coarse?1.5:2,half=16*z,off=new AbortController(),on={signal:off.signal,passive:true};
  const el=document.createElement('div');el.className='run-cat';el.setAttribute('aria-hidden','true');
  el.style.cssText=`position:fixed;left:-16px;top:-16px;width:32px;height:32px;z-index:1200;pointer-events:none;image-rendering:pixelated;background-size:256px 128px;transition:transform .1s linear`;
  const home=()=>({x:half+8,y:innerHeight-half-8});
  let p=home(),t=home(),n=0,still=0,act:string|null=null,k=0,wake=0,timer:ReturnType<typeof setTimeout>|undefined,atHome=coarse;
  const show=(name:string,i=0)=>{const s=S[name][i%S[name].length];el.style.backgroundPosition=`${-s[0]*32}px ${-s[1]*32}px`;el.dataset.act=name};
  const place=()=>{el.style.transform=`translate(${Math.round(p.x)}px,${Math.round(p.y)}px) scale(${z})`};
  const go=(x:number,y:number)=>{t={x,y}};
  function rest(){still++;
    if(!act&&still>25&&Math.random()<.06){const o:string[]=['scratchSelf','sleep','sleep'];if(p.x<half+12)o.push('wallW');if(p.x>innerWidth-half-12)o.push('wallE');if(p.y<half+12)o.push('wallN');act=o[Math.floor(Math.random()*o.length)];k=0}
    if(!act)return show('idle');
    k++;if(act==='sleep')return k<8?show('tired'):k>250?(act=null,still=0):show('sleep',k>>2);
    show(act,k);if(k>14){act=null;still=0}}
  function tick(){if(document.hidden)return;
    if(calm.matches){p=home();place();return show('idle')}
    p.x=Math.min(Math.max(p.x,half),innerWidth-half);p.y=Math.min(Math.max(p.y,half),innerHeight-half);
    const tx=Math.min(Math.max(t.x,half),innerWidth-half),ty=Math.min(Math.max(t.y,half),innerHeight-half),dx=tx-p.x,dy=ty-p.y,far=Math.hypot(dx,dy),stop=atHome?4:half+22;
    if(far<=stop){place();wake=0;return rest()}
    if(still>1&&wake<3){wake++;act=null;place();return show('alert')}
    still=0;act=null;n++;const v=Math.min(far-stop+2,Math.max(16,Math.min(64,far/7)));
    show(((dy/far<-.5?'N':dy/far>.5?'S':'')+(dx/far>.5?'E':dx/far<-.5?'W':''))||'idle',n);p.x+=dx/far*v;p.y+=dy/far*v;place()}
  addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){clearTimeout(timer);atHome=false;go(e.clientX,e.clientY);}},on);
  addEventListener('click',e=>{if((e as PointerEvent).pointerType==='mouse'||!e.clientX&&!e.clientY||(e.target as Element).closest?.('input,textarea,select,.uri-modal'))return;clearTimeout(timer);atHome=false;go(e.clientX,e.clientY);timer=setTimeout(()=>{atHome=true;const h=home();go(h.x,h.y);},5000);},on);
  addEventListener('resize',()=>{if(atHome){const h=home();go(h.x,h.y);}},on);
  let want='';const setColor=async(c:string)=>{want=c;const u=await catSheet(c);if(want===c)el.style.backgroundImage=`url(${u})`};
  setColor(color);show('idle');place();parent.appendChild(el);document.documentElement.classList.add('has-cat');const id=setInterval(tick,100);
  return{el,setColor,destroy(){clearInterval(id);clearTimeout(timer);off.abort();el.remove();document.documentElement.classList.remove('has-cat')}}}
