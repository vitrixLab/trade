const scale = BigInt(100000000);
const cent = scale * scale / BigInt(100);
const feeScale = BigInt(1000);
const cap = BigInt(1000000);

export function units(value:string) {
  if (!/^(0|[1-9]\d{0,8})(\.\d{1,8})?$/.test(value)) return BigInt(0);
  const [whole, fraction=""] = value.split(".");
  return BigInt(whole)*scale + BigInt(fraction.padEnd(8,"0"));
}
export function money(cents:bigint) {
  const absolute=cents<0 ? -cents : cents;
  return (cents<0?"-$":"$")+(absolute/BigInt(100)).toLocaleString("en-US")+"."+
    String(absolute%BigInt(100)).padStart(2,"0");
}
export function fill(price:string, quantity:string) {
  const value = units(price)*units(quantity);
  const gross = (value+cent/BigInt(2))/cent;
  const fee = (value+cent*BigInt(500))/(cent*feeScale);
  return {price,quantity,gross,fee,cost:gross+fee,proceeds:gross-fee,
    minimum:value>=cent,valid:value>=cent && value*(feeScale+BigInt(1))<=cap*cent*feeScale};
}
