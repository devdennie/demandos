import Image from "next/image";

import { cn } from "@/components/ui";
import { PLACES, placeSrc } from "@/lib/places";

export function PlacePhoto({
  slug,
  label,
  className,
  imageClassName,
  priority = false,
  decorative = false,
  mark = false,
}: {
  slug: string;
  label?: string;
  className?: string;
  imageClassName?: string;
  priority?: boolean;
  decorative?: boolean;
  mark?: boolean;
}) {
  const frame = PLACES[slug];
  if (!frame) {
    return <div className={cn("bg-[var(--paper-2)]", className)} aria-hidden="true" />;
  }

  return (
    <figure
      className={cn("relative overflow-hidden bg-[var(--paper-2)]", className)}
      aria-hidden={decorative ? true : undefined}
    >
      <Image
        src={placeSrc(frame.file)}
        alt={decorative ? "" : frame.alt}
        fill
        priority={priority}
        sizes="(min-width: 1024px) 560px, 100vw"
        className={cn(
          "object-cover transition-transform duration-700 group-hover:scale-[1.03]",
          imageClassName,
        )}
        style={imageClassName ? undefined : { objectPosition: frame.position }}
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/50 to-transparent" />
      {label ? (
        <figcaption
          className="pointer-events-none absolute bottom-3 left-4 text-sm text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
          aria-hidden="true"
        >
          {label}
        </figcaption>
      ) : null}
      {mark ? (
        <span
          aria-hidden="true"
          className="absolute right-3 bottom-3 flex h-8 w-8 items-center justify-center rounded-full border border-white/80 bg-black/45 text-white"
        >
          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
            <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      ) : null}
    </figure>
  );
}
