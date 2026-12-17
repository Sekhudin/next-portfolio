import { getTranslations } from "next-intl/server";

import { LanguageToggle } from "@/components/language-toggle";
import { DesktopNavigation } from "@/components/navigation/desktop-navigation";
import { MobileNavigation } from "@/components/navigation/mobile-navigation";
import { profileHref } from "@/components/navigation/navigation-config";
import { ThemeToggle } from "@/components/theme-toggle";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Link } from "@/i18n/navigation";

export async function GlobalNavigation() {
  const t = await getTranslations("Navigation");

  return (
    <header className="fixed inset-x-0 top-0 z-navigation px-4 pt-4 sm:px-6">
      <div className="mx-auto grid h-navbar max-w-shell grid-cols-[1fr_auto_1fr] items-center gap-4">
        <Link
          aria-label={t("homeAriaLabel")}
          className="group/avatar-link flex size-10 shrink-0 items-center justify-center justify-self-start rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          href={profileHref}
        >
          <Avatar
            className="size-10 rounded-full border border-border bg-background text-xs font-semibold text-muted-foreground shadow-control transition-colors duration-fast group-hover/avatar-link:border-nav-active-foreground group-hover/avatar-link:bg-nav-active/10"
            size="lg"
          >
            <AvatarImage src="/avatar.webp" alt={t("avatarAlt")} className="object-cover" />
            <AvatarFallback>{t("avatarFallback")}</AvatarFallback>
          </Avatar>
        </Link>

        <div className="justify-self-center">
          <DesktopNavigation />
        </div>

        <div className="flex shrink-0 items-center justify-self-end gap-2">
          <ThemeToggle />
          <LanguageToggle />
          <MobileNavigation />
        </div>
      </div>
    </header>
  );
}
