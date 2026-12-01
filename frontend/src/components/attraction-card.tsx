import Link from "next/link";
import type { ReactNode } from "react";

import { PlacePhoto } from "@/components/place-photo";
import { cn } from "@/components/ui";
import { categoryLabel, classLabel, usd } from "@/lib/format";
import { storyFigure, storyHref } from "@/lib/stories";
import type { Opportunity } from "@/lib/types";

export function AttractionCard({
  slug,
  eyebrow,
  title,
  description,
  meta,
  photoLabel,
  figure,
  figureLabel,
  figureClassName,
  href,
  priority = false,
  imageClassName,
  balanced = false,
  mark = false,
  children,
}: {
  slug: string;
  eyebrow: string;
  title: string;
  description?: string;
  meta: ReactNode;
  photoLabel: string;
  figure?: string;
  figureLabel?: string;
  figureClassName?: string;
  href?: string;
  priority?: boolean;
  imageClassName?: string;
  balanced?: boolean;
  mark?: boolean;
  children?: ReactNode;
}) {
  const body = (
    <>
      <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[var(--faint)]">{eyebrow}</p>
      <div className="mt-3 flex items-start justify-between gap-4">
        <h3
          className={cn(
            "min-w-0 flex-1 font-serif text-[2.35rem] leading-[0.95] sm:text-[2.75rem]",
            balanced && "min-h-[1.9em]",
          )}
        >
          {title}
        </h3>
        {figure ? (
          <p className={cn("text-right", figureClassName)}>
            <span className="font-serif block text-5xl leading-none tabular-nums">{figure}</span>
            {figureLabel ? (
              <span className="mt-1 block text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--faint)]">
                {figureLabel}
              </span>
            ) : null}
          </p>
        ) : null}
      </div>
      {description ? (
        <p className={cn("mt-3 text-sm leading-relaxed text-[var(--muted)]", balanced && "min-h-[2.75rem] line-clamp-2")}>
          {description}
        </p>
      ) : null}
      <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[var(--line)] pt-3 text-sm text-[var(--muted)]">
        <span aria-hidden="true">→</span>
        {meta}
      </p>
      <PlacePhoto
        slug={slug}
        label={photoLabel}
        priority={priority}
        decorative
        mark={mark}
        imageClassName={imageClassName}
        className="mt-4 aspect-[16/10]"
      />
      {children}
    </>
  );

  if (href) {
    return (
      <Link href={href} className="group block focus-visible:outline-offset-8">
        {body}
      </Link>
    );
  }

  return <article className="group">{body}</article>;
}

export function OpportunityCard({
  item,
  priority = false,
  href,
  children,
}: {
  item: Opportunity;
  priority?: boolean;
  href?: string | null;
  children?: ReactNode;
}) {
  const figure = storyFigure(item);
  const hotspot = item.classification === "hotspot";
  const destination = href === undefined ? storyHref(item) : href ?? undefined;

  return (
    <AttractionCard
      slug={item.attraction_slug}
      eyebrow={`${item.place} · ${categoryLabel(item.category)}`}
      title={item.attraction_name}
      description={item.summary}
      photoLabel={item.place}
      figure={figure.value}
      figureLabel={figure.label}
      figureClassName={hotspot ? "text-[var(--hot)]" : undefined}
      href={destination}
      priority={priority}
      balanced
      mark={Boolean(destination)}
      meta={
        <>
          <span>
            {usd(item.typical_booking_usd)} typical · {item.period_label}
          </span>
          <span className={hotspot ? "text-[var(--hot)]" : undefined}>
            {hotspot ? "Hotspot · no spend" : classLabel(item.classification)}
            {item.campaign_id ? " · Campaign open" : ""}
          </span>
        </>
      }
    >
      {children}
    </AttractionCard>
  );
}
