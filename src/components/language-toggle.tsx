"use client";

import { CheckIcon } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { useAvailableLocales } from "@/components/locale-availability-provider";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { usePathname, useRouter } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";

export function LanguageToggle() {
  const activeLocale = useLocale() as AppLocale;
  const availableLocales = useAvailableLocales();
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations("LanguageToggle");

  function handleSelectLocale(targetLocale: AppLocale) {
    if (targetLocale === activeLocale) return;
    router.replace(pathname, { locale: targetLocale });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            aria-label={t("selectAriaLabel")}
            className="rounded-full shadow-control"
            size="icon"
            variant="outline"
          />
        }
      >
        {t(`locales.${activeLocale}.code`)}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t("menuLabel")}</DropdownMenuLabel>
          {availableLocales.map((locale) => {
            const isActive = locale === activeLocale;

            return (
              <DropdownMenuItem
                aria-current={isActive ? "true" : undefined}
                key={locale}
                onClick={() => handleSelectLocale(locale)}
              >
                <span className="flex-1">
                  {t(`locales.${locale}.name`)} ({t(`locales.${locale}.code`)})
                </span>
                {isActive ? (
                  <CheckIcon aria-hidden="true" className="text-nav-active-foreground" />
                ) : null}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
