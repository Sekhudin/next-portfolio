"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

type ExpandableDescriptionProps = {
  id: string;
  paragraphs: readonly string[];
  seeMoreLabel: string;
  seeLessLabel: string;
};

export function ExpandableDescription({
  id,
  paragraphs,
  seeMoreLabel,
  seeLessLabel,
}: ExpandableDescriptionProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [isOverflowing, setIsOverflowing] = useState(false);

  useEffect(() => {
    const element = containerRef.current;
    if (!element || expanded) {
      return;
    }

    const checkOverflow = () => {
      setIsOverflowing(element.scrollHeight > element.clientHeight + 1);
    };

    checkOverflow();

    const observer = new ResizeObserver(checkOverflow);
    observer.observe(element);

    let cancelled = false;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) {
          checkOverflow();
        }
      });
    }

    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [expanded]);

  const showToggle = expanded || isOverflowing;

  return (
    <div>
      <div
        className={cn(
          "space-y-3 text-sm leading-relaxed text-muted-foreground sm:text-base",
          !expanded && "line-clamp-5",
        )}
        id={id}
        ref={containerRef}
      >
        {paragraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>

      {showToggle ? (
        <button
          aria-controls={id}
          aria-expanded={expanded}
          className="mt-2 inline-block cursor-pointer text-sm font-medium text-nav-active-foreground transition-colors duration-fast hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onClick={() => setExpanded((current) => !current)}
          type="button"
        >
          {expanded ? seeLessLabel : seeMoreLabel}
        </button>
      ) : null}
    </div>
  );
}
