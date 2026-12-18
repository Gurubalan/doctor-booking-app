import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Book a clinic appointment",
  description: "Pick a date and a free 15-minute slot.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
