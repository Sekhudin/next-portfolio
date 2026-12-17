import { SquirrelIcon } from "lucide-react";
import Link from "next/link";

import { ErrorPage } from "@/components/error-page";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <ErrorPage
      action={
        <Link className={cn(buttonVariants({ size: "lg" }))} href="/">
          Go to Homepage
        </Link>
      }
      code="404"
      description="The page you’re looking for doesn’t exist or may have been moved."
      icon={<SquirrelIcon className="size-13 stroke-[1.5] sm:size-16" />}
      name="Not Found"
      title="Page Not Found"
    />
  );
}
