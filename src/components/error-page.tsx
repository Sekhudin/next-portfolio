import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type ErrorPageProps = {
  action: ReactNode;
  className?: string;
  code: "404" | "500";
  description: string;
  icon: ReactNode;
  name: string;
  title: string;
};

export function ErrorPage({
  action,
  className,
  code,
  description,
  icon,
  name,
  title,
}: ErrorPageProps) {
  return (
    <main
      className={cn(
        "flex min-h-[calc(100dvh-var(--layout-content-offset))] items-center justify-center px-6 py-10",
        className,
      )}
    >
      <div className="flex w-full max-w-lg -translate-y-[4vh] flex-col items-center text-center">
        <div className="flex items-center justify-center text-left">
          <div
            aria-hidden="true"
            className="mr-2.5 shrink-0 text-foreground/90 drop-shadow-xs sm:mr-3"
          >
            {icon}
          </div>
          <span aria-hidden="true" className="h-13 w-px shrink-0 bg-border sm:h-16" />
          <div className="ml-3 flex flex-col justify-center font-bold text-foreground/90 sm:ml-4">
            <span className="text-2xl leading-[1.1] tracking-tight sm:text-3xl">{code}</span>
            <span className="text-2xl leading-[1.1] tracking-tight whitespace-nowrap sm:text-3xl">
              {name}
            </span>
          </div>
        </div>

        <h1 className="mt-4 text-lg font-semibold tracking-tight text-foreground/90 sm:text-xl">
          {title}
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground sm:text-base">
          {description}
        </p>
        <div className="mt-5">{action}</div>
      </div>
    </main>
  );
}
