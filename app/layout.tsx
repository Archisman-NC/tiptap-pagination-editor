import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tiptap Pagination Editor",
  description: "A4 Pagination Assignment Submission",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body
        className="bg-gray-100 h-full antialiased"
      >
        {children}
      </body>
    </html>
  );
}
