import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { Nav } from "@/components/nav";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "system-manager",
  description: "Homelab status dashboard",
  // Tells Dark Reader (and similar extensions honoring this tag) the site
  // already ships its own dark theme, so it won't invert/recolor the UI.
  other: { "darkreader-lock": "true" },
};

export const viewport: Viewport = {
  // Advertises native dark/light support so browsers' forced-dark modes and
  // extensions keep their hands off, and form controls/scrollbars match.
  colorScheme: "dark light",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0f0f12" },
    { media: "(prefers-color-scheme: light)", color: "#fafafa" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      // `dark` is seeded here so first paint matches defaultTheme with no light
      // flash; next-themes' pre-hydration script swaps it if the user picked light.
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="app-backdrop min-h-full flex flex-col bg-background bg-no-repeat text-foreground">
        <Providers>
          <Nav />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">{children}</main>
        </Providers>
      </body>
    </html>
  );
}
