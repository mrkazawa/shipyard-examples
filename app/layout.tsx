// The HTML shell every page shares: the style sheet and the navigation.
import Link from "next/link";
import "./globals.css";

export const metadata = { title: "Next.js on Shipyard" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <nav>
          <Link href="/">Home</Link>
          <Link href="/notes">Notes</Link>
          <Link href="/files">Files</Link>
          <Link href="/exports">Exports</Link>
        </nav>
        {children}
      </body>
    </html>
  );
}
