import type { CSSProperties } from "react";

type SkeletonProps = {
  variant?: "line" | "block" | "value" | "avatar" | "media";
  width?: CSSProperties["width"];
  height?: CSSProperties["height"];
  className?: string;
};

export function Skeleton({ variant = "line", width, height, className = "" }: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      className={["skeleton", `skeleton-${variant}`, className].filter(Boolean).join(" ")}
      style={{ width, height }}
    />
  );
}
