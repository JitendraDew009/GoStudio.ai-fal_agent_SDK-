import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import "./studio.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Product Studio",
  description: "Turn product photos into advertising images.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("product-studio-theme");var d=t==="light"?"light":t==="system"?(matchMedia("(prefers-color-scheme:light)").matches?"light":"dark"):"dark";document.documentElement.dataset.theme=d;document.documentElement.dataset.motion=localStorage.getItem("studio-motion")==="reduce"?"reduce":"auto";}catch(e){document.documentElement.dataset.theme="dark";}}())`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground">
        {children}
      </body>
    </html>
  );
}
