"use client";

import { CircleXIcon } from "lucide-react";

import { ErrorPage } from "@/components/error-page";
import { Button } from "@/components/ui/button";

export default function ErrorPageBoundary({ reset }: { reset: () => void }) {
  return (
    <ErrorPage
      action={
        <Button onClick={reset} size="lg">
          Try Again
        </Button>
      }
      code="500"
      description="Something went wrong while processing your request. Please try again."
      icon={<CircleXIcon className="size-13 stroke-[1.5] sm:size-16" />}
      name="Server Error"
      title="Something Went Wrong"
    />
  );
}
