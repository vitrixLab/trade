import {ArrowDownToLine, ArrowUpFromLine, Bot, ShoppingBasket} from "lucide-react";

export function ModeIcon({label}:{label:string}) {
  const Icon=label==="Buy"?ShoppingBasket:label==="Bid"?ArrowDownToLine:label==="Ask"?ArrowUpFromLine:Bot;
  return <Icon size={19} strokeWidth={1.8} aria-hidden="true"/>;
}
