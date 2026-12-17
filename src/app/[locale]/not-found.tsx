import { SquirrelIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { ErrorPage } from "@/components/error-page";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export default async function NotFound() {
  const t = await getTranslations("Errors.notFound");

  return (
    <ErrorPage
      action={
        <Link className={cn(buttonVariants({ size: "lg" }))} href="/">
          {t("action")}
        </Link>
      }
      code="404"
      description={t("description")}
      icon={<SquirrelIcon className="size-13 stroke-[1.5] sm:size-16" />}
      name={t("name")}
      title={t("title")}
    />
  );
}
