"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { imagePath, type Preset } from "@/lib/image-presets";

type Props = {path?:string;lead?:boolean;menu?:boolean};

export function NewsImage(props:Props) {
  return <ProgressivePhoto key={props.path} {...props}/>;
}

function ProgressivePhoto({path:publisherPath,lead=false,menu=false}:Props) {
  const [path,setPath] = useState(publisherPath);
  const resolving=path?.endsWith("/resolve");
  const frame = useRef<HTMLSpanElement>(null);
  const [preview,setPreview] = useState<"pending"|"ready"|"failed">("pending");
  const [size,setSize] = useState<Preset>();
  const [quality,setQuality] = useState<"pending"|"ready"|"failed">("pending");

  // Resolve metadata once, on demand, then use the same photo for both sizes.
  useEffect(()=>{
    const node=frame.current;
    if (!resolving || !path || !node) return;
    const controller=new AbortController();
    const observer=new IntersectionObserver(entries=>{
      if (!entries.some(entry=>entry.isIntersecting)) return;
      observer.disconnect();
      fetch(path,{signal:controller.signal})
        .then(response=>response.ok ? response.json() : undefined)
        .then(data=>{if (!controller.signal.aborted) setPath(data?.path);})
        .catch(()=>{if (!controller.signal.aborted) setPath(undefined);});
    },{rootMargin:"250px"});
    observer.observe(node);
    return ()=>{observer.disconnect();controller.abort();};
  },[path,resolving]);

  useEffect(()=>{
    const node = frame.current;
    if (!node || menu || preview !== "ready") return;
    const observer = new IntersectionObserver(entries=>{
      if (!entries.some(entry=>entry.isIntersecting)) return;
      observer.disconnect();
      const pixels = node.clientWidth * window.devicePixelRatio;
      setSize(pixels <= 480 ? "mobile" : pixels <= 640 ? "card" : pixels <= 960 ? "feature" : "article");
    });
    const start = ()=>observer.observe(node);
    if (document.readyState === "complete") start();
    else window.addEventListener("load",start,{once:true});
    return ()=>{
      window.removeEventListener("load",start);
      observer.disconnect();
    };
  },[preview,menu]);

  const failed=preview==="failed";
  const placeholder="/images/news-image-unavailable.svg";
  return <span ref={frame} className={menu ? "relative block h-16 w-[84px] shrink-0 overflow-hidden rounded-lg" :
    "relative mb-3 block aspect-video w-full overflow-hidden rounded-xl"} aria-hidden="true">
    {failed ? <Image fill unoptimized alt="" src={placeholder} className="object-cover"/> :
      !resolving && <Image fill unoptimized alt="" className="object-cover"
        preload={lead}
        src={path ? path+"/preview.jpg" : imagePath("source-trail",menu ? "menu" : "preview",menu ? "webp" : "jpg")}
        onLoad={()=>setPreview("ready")}
        onError={()=>path ? setPath(undefined) : setPreview("failed")}/>}
    {size && quality !== "failed" && <Image fill unoptimized alt="" loading="eager"
      className={`object-cover motion-safe:transition-opacity ${quality === "ready" ? "opacity-100" : "opacity-0"}`}
      src={path ? path+"/"+size+".webp" : imagePath("source-trail",size,"webp")} onLoad={()=>setQuality("ready")} onError={()=>setQuality("failed")}/>}
    {!path && !failed && !menu && <span className="absolute bottom-2 left-2 rounded bg-black/75 px-2 py-1 text-xs text-white">
      Illustration · Unsplash
    </span>}
  </span>;
}
