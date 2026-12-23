import versions from "./photo-versions.json";

export const presets = {
  preview: [160,90], menu: [160,100], mobile: [480,270], card: [640,360],
  feature: [960,540], article: [1200,675],
} as const;
export type Preset = keyof typeof presets;
export type Asset = keyof typeof versions;

export function approved(id: string): id is Asset {
  return Object.hasOwn(versions,id);
}

export function imagePath(id: Asset, size: Preset, format: "webp" | "jpg") {
  return `/api/images/${id}/v1-${versions[id].slice(0,16)}/${size}.${format}`;
}
