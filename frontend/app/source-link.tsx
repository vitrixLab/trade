import type { ComponentPropsWithoutRef } from "react";

type Props = Omit<ComponentPropsWithoutRef<"a">, "target" | "rel" | "href"> & { href: string };

// App destinations are relative. Public sources can also be protocol-relative.
export function SourceLink({href, ...props}: Props) {
  const external = /^(?:https?:)?\/\//i.test(href);
  return <a {...props} href={href}
    target={external ? "_blank" : undefined}
    rel={external ? "noopener noreferrer" : undefined}
    aria-describedby={external ? "external-tab-note" : props["aria-describedby"]}
    title={external ? "Opens in a new tab" : props.title}/>;
}
