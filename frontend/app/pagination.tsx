import Link from "next/link";

export function paginate<T>(items:T[], page:string | string[] | undefined, size:number) {
  const requested = typeof page === "string" && /^[1-9]\d*$/.test(page) ? Number(page) : 1;
  const pages = Math.max(1,Math.ceil(items.length / size));
  const current = Math.min(requested,pages);
  return {current,pages,entries:items.slice((current-1)*size,current*size)};
}

export function Pagination({path,current,pages}:{path:string;current:number;pages:number}) {
  if (pages < 2) return null;
  const url = (n:number) => n === 1 ? path : path+(path.includes("?") ? "&" : "?")+"page="+n;
  return <nav aria-label="Pagination" className="my-5 flex flex-wrap items-center justify-center gap-2 text-sm font-semibold">
    {current > 1 && <Link className="p-3 underline" href={url(current-1)} rel="prev">Previous</Link>}
    <span aria-current="page" className="rounded-xl bg-white p-3">Page {current} of {pages}</span>
    {current < pages && <Link className="p-3 underline" href={url(current+1)} rel="next">Next</Link>}
  </nav>;
}
