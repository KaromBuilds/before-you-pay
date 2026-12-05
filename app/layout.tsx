import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import AuthButton from "@/components/AuthButton";

export const metadata: Metadata = {
  title: "Before You Pay — see what you'd lose if the size fails",
  description:
    "Upload your checkout screenshot and see, before paying, the pesos you'd lose if the size fails under that store's real return rule.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans antialiased">
        <header className="z-20 border-b border-line bg-white/95 backdrop-blur sm:sticky sm:top-0">
          <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:gap-3">
            <Link href="/" className="whitespace-nowrap text-base font-extrabold tracking-tight text-navy sm:text-lg">
              Before You Pay
            </Link>
            <nav className="flex flex-wrap items-center justify-end gap-x-2.5 gap-y-1 text-sm sm:gap-x-5">
              <Link href="/product" className="font-semibold text-navy hover:underline">Check</Link>
              <Link href="/rules" className="text-mute hover:text-navy">Rules</Link>
              <Link href="/pricing" className="text-mute hover:text-navy">Pricing</Link>
              <Link href="/history" className="hidden text-mute hover:text-navy sm:inline">History</Link>
              <Link href="/about" className="hidden text-mute hover:text-navy sm:inline">About</Link>
              <Link href="/dashboard" className="hidden text-mute hover:text-navy sm:inline">Dashboard</Link>
              <Link href="/docs" className="hidden text-mute hover:text-navy sm:inline">Docs</Link>
              <AuthButton />
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-3xl px-4 pb-16 pt-6">{children}</main>
        <footer className="border-t border-line bg-white pb-16">
          <div className="mx-auto flex max-w-3xl flex-wrap justify-between gap-2 px-4 py-5 text-xs text-mute">
            <span>No store pays us. No affiliate links. We never recommend a product.</span>
            <span className="flex flex-wrap gap-x-3 gap-y-1">
              <Link href="/product?sample=1" className="hover:text-navy">Demo</Link>
              <Link href="/rules" className="hover:text-navy">Rules</Link>
              <Link href="/pricing" className="hover:text-navy">Pricing</Link>
              <Link href="/simulator" className="hover:text-navy">Simulator</Link>
              <Link href="/dashboard" className="hover:text-navy">Dashboard</Link>
              <Link href="/docs" className="hover:text-navy">Docs</Link>
              <Link href="/history" className="hover:text-navy">History</Link>
              <Link href="/about" className="hover:text-navy">About</Link>
              <Link href="/privacy" className="hover:text-navy">Privacy</Link>
              <a href="https://github.com/KaromBuilds/before-you-pay" className="hover:text-navy">Code</a>
            </span>
          </div>
        </footer>
      </body>
    </html>
  );
}
