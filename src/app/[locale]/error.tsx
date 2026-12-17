"use client";

import { CircleXIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { ErrorPage } from "@/components/error-page";
import { Button } from "@/components/ui/button";

export default function ErrorPageBoundary({ reset }: { reset: () => void }) {
  const t = useTranslations("Errors.serverError");

  return (
    <ErrorPage
      action={
        <Button onClick={reset} size="lg">
          {t("action")}
        </Button>
      }
      code="500"
      description={t("description")}
      icon={<CircleXIcon className="size-13 stroke-[1.5] sm:size-16" />}
      name={t("name")}
      title={t("title")}
    />
  );
}
