import type { Metadata } from "next";
import "./globals.css";
import { Figtree } from "next/font/google";
import { GlobalNavigation } from "@/components/global-navigation";
import { ThemeProvider } from "@/components/theme-provider";
import { cn } from "@/lib/utils";

const figtree = Figtree({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "Next Portfolio",
  description: "Personal portfolio website.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={cn("font-sans", figtree.variable)} suppressHydrationWarning>
      <body>
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          disableTransitionOnChange
          enableSystem={false}
        >
          <GlobalNavigation />
          <div className="min-h-screen pt-content-offset">{children}</div>
        </ThemeProvider>
      </body>
    </html>
  );
}
