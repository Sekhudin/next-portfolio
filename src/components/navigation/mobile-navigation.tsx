"use client";

import { MenuIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

import { navigationItems } from "./navigation-config";

function isActivePath(pathname: string, href: string) {
  return pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
}

export function MobileNavigation() {
  const pathname = usePathname();
  const t = useTranslations("Navigation");

  return (
    <div className="md:hidden">
      <Sheet>
        <SheetTrigger
          render={
            <Button
              aria-label={t("openMenuAriaLabel")}
              className="shadow-control"
              size="icon"
              variant="outline"
            />
          }
        >
          <MenuIcon aria-hidden="true" />
        </SheetTrigger>
        <SheetContent className="w-[min(20rem,calc(100vw-2rem))]" side="right">
          <SheetHeader>
            <SheetTitle>{t("mobileTitle")}</SheetTitle>
            <SheetDescription>{t("mobileDescription")}</SheetDescription>
          </SheetHeader>
          <nav aria-label={t("mobileAriaLabel")} className="px-6">
            <ul className="flex flex-col gap-2">
              {navigationItems.map((item) => {
                const active = isActivePath(pathname, item.href);

                return (
                  <li key={item.href}>
                    <Link
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex min-h-11 items-center rounded-lg px-3 text-base font-medium text-muted-foreground transition-colors duration-fast hover:bg-nav-active/10 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        active && "bg-nav-active/10 text-nav-active-foreground",
                      )}
                      href={item.href}
                    >
                      {t(`items.${item.key}`)}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </SheetContent>
      </Sheet>
    </div>
  );
}
