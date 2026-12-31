"use client";
import {useEffect,useRef} from "react";
import {CloseIcon} from "./Icons";

type Album={id:string;title:string;startDate:string|null;photos:string[];coverPhotoId:string|null};
/** The keyboard and tap alternative to dragging one album onto another. */
export default function MergeDialog({source,targets,onPick,onClose}:{source:Album;targets:Album[];onPick:(targetId:string)=>void;onClose:()=>void}) {
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const node=dialog.current;if(node&&!node.open)node.showModal();},[]);
 return <dialog ref={dialog} className="merge-dialog" aria-labelledby="merge-heading" onClose={onClose} onClick={event=>{if(event.target===event.currentTarget)event.currentTarget.close();}}>
  <div className="merge-panel"><div className="merge-head"><h2 id="merge-heading">把「{source.title}」合併到</h2><button type="button" className="album-close" aria-label="關閉" onClick={()=>dialog.current?.close()}><CloseIcon/></button></div>
  <p>照片和文字會加到你選的相簿，之後仍可復原。</p>
  <ul>{targets.map(album=>{const cover=album.coverPhotoId||album.photos[0];return <li key={album.id}><button type="button" className="merge-target" onClick={()=>{onPick(album.id);dialog.current?.close();}}>{cover?<img src={`/api/uri/photos/${cover}`} alt="" loading="lazy"/>:<span className="merge-blank" aria-hidden="true"/>}<span><strong>{album.title}</strong><small>{album.startDate?album.startDate.replaceAll("-","."):"日期未定"} · {album.photos.length} 張照片</small></span></button></li>;})}</ul></div>
 </dialog>;
}
