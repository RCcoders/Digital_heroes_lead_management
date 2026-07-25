import type { Metadata, Viewport } from "next";
import "./globals.css";
import Providers from "./providers";
import Footer from "@/components/Footer";

// Move viewport and themeColor to the Viewport export (Next.js 14 requirement)
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1A1F2E",
};

export const metadata: Metadata = {
  title: {
    default: "Pulse — Lead Management",
    template: "%s | Pulse",
  },
  description:
    "Pulse is a calm, fast lead management tool for focused sales teams. Capture, own, and move leads through your pipeline — nothing more, nothing less.",
  keywords: ["lead management", "sales pipeline", "CRM", "Pulse"],
  authors: [{ name: "Digital Heroes" }],
  openGraph: {
    title: "Pulse — Lead Management",
    description: "A calm, fast lead management tool for focused sales teams.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Google Fonts are loaded in globals.css via @import */}
      </head>
      <body className="min-h-screen flex flex-col bg-fog text-ink font-sans antialiased">
        <Providers>
          <div className="flex-1 flex flex-col">{children}</div>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
