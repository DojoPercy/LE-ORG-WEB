import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OrgOS Admin Console",
  description: "Organizational hierarchy management for the LEChurch platform",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
