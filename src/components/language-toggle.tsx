"use client";

import { CheckIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const languages = [
  { code: "EN", name: "English", active: true },
  { code: "ID", name: "Indonesia", active: false },
] as const;

export function LanguageToggle() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            aria-label="Select language"
            className="rounded-full shadow-control"
            size="icon"
            variant="outline"
          />
        }
      >
        EN
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Language</DropdownMenuLabel>
          {languages.map((language) => (
            <DropdownMenuItem
              aria-current={language.active ? "true" : undefined}
              key={language.code}
            >
              <span className="flex-1">
                {language.name} ({language.code})
              </span>
              {language.active ? (
                <CheckIcon aria-hidden="true" className="text-nav-active-foreground" />
              ) : null}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
