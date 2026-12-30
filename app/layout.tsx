import Link from "next/link";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata = { title: "PaperTrail" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <nav>
          <strong>PaperTrail</strong>
          <Link href="/">Orders</Link>
          <Link href="/pick">Today&apos;s 10</Link>
          <Link href="/status">Customer status page</Link>
        </nav>
        <main>{children}</main>
      </body>
    </html>
  );
}