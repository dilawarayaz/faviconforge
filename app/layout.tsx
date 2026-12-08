import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FaviconForge — Favicon Generator & Icon Studio",
  description:
    "Design a favicon for your website in seconds — draw it pixel by pixel, stamp a letter or emoji, or import any image. Preview it in a real browser tab, then export a proper multi-size .ico file and PNGs. Free, no sign-up, 100% client-side.",
  keywords: [
    "favicon generator",
    "favicon maker",
    "favicon creator",
    "icon generator",
    "favicon editor",
    "pixel art favicon",
    "favicon ico",
    "free favicon",
    "website icon maker",
    "favicon png",
  ],
  openGraph: {
    title: "FaviconForge — Favicon Generator & Icon Studio",
    description:
      "Draw a favicon pixel by pixel, stamp a letter or emoji, preview it in a browser tab, and export a real multi-size .ico file. Free, no sign-up, nothing uploaded.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-slate-100 text-slate-900 antialiased">{children}</body>
    </html>
  );
}
