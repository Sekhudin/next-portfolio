import "./globals.css";

import { SquirrelIcon } from "lucide-react";
import Link from "next/link";

import { ErrorPage } from "@/components/error-page";
import { buttonVariants } from "@/components/ui/button";
import { routing } from "@/i18n/routing";
import { cn } from "@/lib/utils";

export default function RootNotFound() {
  return (
    <html className="error-document" lang={routing.defaultLocale}>
      <body>
        <ErrorPage
          action={
            <Link className={cn(buttonVariants({ size: "lg" }))} href={`/${routing.defaultLocale}`}>
              Go to Homepage
            </Link>
          }
          className="min-h-dvh"
          code="404"
          description="The page you’re looking for doesn’t exist or may have been moved."
          icon={<SquirrelIcon className="size-13 stroke-[1.5] sm:size-16" />}
          name="Not Found"
          title="Page Not Found"
        />
      </body>
    </html>
  );
}
