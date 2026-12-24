type Draft = {title:string; body:string};
const storage = "trade:editor:v1";

export async function openRecovery(signal:AbortSignal) {
  const response = await fetch("/api/v1/auth/blog/recovery", {method:"POST", cache:"no-store", signal});
  if (!response.ok) throw Error();
  const {key,expires} = await response.json();
  if (!/^[0-9a-f]{64}$/.test(key) || !Number.isSafeInteger(expires)) throw Error();
  const bytes = Uint8Array.from(key.match(/../g), (v:string)=>parseInt(v,16));
  const secret = await crypto.subtle.importKey("raw",bytes,"AES-GCM",false,["encrypt","decrypt"]);
  const id = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))).join("-");
  const slot = storage + ":" + id;
  const until = expires * 1000;
  let revision = 0;
  let draft:Draft | undefined;
  for (const name of Object.keys(sessionStorage)) {
    if (!name.startsWith(storage + ":")) continue;
    try {
      const record = JSON.parse(sessionStorage.getItem(name) ?? "null");
      if (!(record.until > Date.now())) sessionStorage.removeItem(name);
      else if (name === slot && record.until === until) {
        const plain = await crypto.subtle.decrypt({name:"AES-GCM",iv:new Uint8Array(record.iv)},
          secret,new Uint8Array(record.data));
        draft = JSON.parse(new TextDecoder().decode(plain));
      }
    } catch { sessionStorage.removeItem(name); }
  }
  return {
    draft, until,
    discard() {
      revision++;
      try { sessionStorage.removeItem(slot); } catch { /* Storage may have been disabled. */ }
    },
    async save(value:Draft) {
      const version = ++revision;
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const data = await crypto.subtle.encrypt({name:"AES-GCM",iv},secret,
        new TextEncoder().encode(JSON.stringify(value)));
      if (version !== revision) return false;
      if (Date.now() >= until) throw Error();
      sessionStorage.setItem(slot,JSON.stringify({until,iv:Array.from(iv),data:Array.from(new Uint8Array(data))}));
      return true;
    },
  };
}
