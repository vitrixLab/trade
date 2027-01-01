const localNames = ["localhost","127.0.0.1","[::1]"];

export function loopbackName(hostname:string) {
  return localNames.includes(hostname);
}

// Navigation can lack Origin and Sec-Fetch-Site. The write route checks both separately.
export function directLoopback(h:Pick<Headers,"get"|"has">,url?:URL) {
  const host=h.get("host");
  if(!host || h.has("forwarded") || h.has("x-real-ip")) return false;
  const proto=url?.protocol.slice(0,-1) ?? h.get("x-forwarded-proto") ?? "http";
  if(proto!=="http" && proto!=="https") return false;
  let target:URL;
  try { target=url ?? new URL(proto+"://"+host); } catch { return false; }
  // Next normalizes the URL hostname on loopback. Match the original Host and port too.
  if(!loopbackName(target.hostname) ||
    !localNames.some(name=>host===name+(target.port?":"+target.port:""))) return false;
  return (!h.has("x-forwarded-host") || h.get("x-forwarded-host")===host) &&
    (!h.has("x-forwarded-for") || ["127.0.0.1","::1","::ffff:127.0.0.1"].includes(h.get("x-forwarded-for")!)) &&
    (!h.has("x-forwarded-proto") || h.get("x-forwarded-proto")===proto) &&
    (!h.has("x-forwarded-port") || h.get("x-forwarded-port")===(target.port || (proto==="https"?"443":"80")));
}
