import { storyPhotoPath } from "@/lib/news-photo";
import { headlines, outlets } from "@/lib/headlines";

async function read(outlet: string[]) {
  const response = await fetch(outlet[1], {cache:"no-store", signal:AbortSignal.timeout(4500)});
  if (!response.ok) return [];
  const xml = await response.text();
  return xml.length <= 1500000 ? headlines(xml, outlet) : [];
}

export async function GET() {
  const batches = await Promise.all(outlets.map(outlet => read(outlet).catch(() => [])));
  const unique = new Map(batches.flatMap((stories,index)=>stories.map(story => {
    const {id,title,source,url,date,summary}=story;
    return [url,{id,title,source,url,date,summary,photoPath:storyPhotoPath(story,index)}] as const;
  })));
  const stories = Array.from(unique.values()).sort((a,b) => b.date-a.date);
  return Response.json({stories, available:batches.filter(b => b.length).length, total:outlets.length},
    stories.length === 0
      ? {status:503, headers:{"Cache-Control":"no-store"}}
      : {headers:{"Cache-Control":"public, max-age=60, s-maxage=900"}});
}
