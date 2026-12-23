"use client";

import { useState } from "react";
import { approved, imagePath, presets, type Preset } from "@/lib/image-presets";

type Props = {id?:string; alt:string; size:"menu"|"card"|"article"; className?:string};

export function EditorialImage({id,alt,size,className}:Props) {
  const [failed,setFailed] = useState<string>();
  const [width,height] = presets[size];
  const asset = id && approved(id) && failed !== id ? id : undefined;
  const candidates: Preset[] = size === "menu" ? ["menu"] : ["mobile","card","feature","article"];
  const sizes = size === "menu" ? "84px" : "(max-width:760px) calc(100vw - 60px), (max-width:1018px) calc(100vw - 400px), 620px";
  const sources = (format:"jpg"|"webp") => asset ? candidates.map(p =>
    `${imagePath(asset,p,format)} ${presets[p][0]}w`).join(", ") : undefined;

  return <picture className="contents">
    {asset && <source type="image/webp" sizes={sizes} srcSet={sources("webp")}/>}
    <img alt={alt} className={className} width={width} height={height}
      loading={size === "article" ? "eager" : "lazy"}
      sizes={asset ? sizes : undefined} srcSet={sources("jpg")}
      src={asset ? imagePath(asset,size,"jpg") : "/images/news-image-unavailable.svg"}
      ref={node => {
        // A cached failure can precede hydration and the error listener.
        if (asset && node?.complete && !node.naturalWidth) setFailed(asset);
      }}
      onError={asset ? () => setFailed(asset) : undefined}/>
  </picture>;
}
