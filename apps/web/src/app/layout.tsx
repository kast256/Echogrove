import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import { PlayerProvider } from "@/components/PlayerContext";
import { PlayerBar } from "@/components/PlayerBar";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "EchoGrove",
  description: "Music, owned by the people who make and buy it.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="bg-black text-white h-screen flex flex-col overflow-hidden selection:bg-emerald-500/30">
        <PlayerProvider>
          
          {/* Top Navigation & Main Layout */}
          <div className="flex flex-1 overflow-hidden">
            
            {/* Left Sidebar */}
            <aside className="w-64 bg-neutral-950 flex-col hidden md:flex border-r border-neutral-900 p-4">
              <div className="mb-8 px-2">
                <Link href="/" className="text-2xl font-black tracking-tighter text-emerald-400">
                  EchoGrove<span className="text-white">.</span>
                </Link>
              </div>
              
              <nav className="flex-1 space-y-1">
                <Link href="/" className="flex items-center gap-4 px-3 py-2.5 rounded-lg hover:bg-neutral-800 transition-colors text-sm font-semibold text-white">
                  <span className="text-lg">🏠</span> Home
                </Link>
                <Link href="/" className="flex items-center gap-4 px-3 py-2.5 rounded-lg hover:bg-neutral-800 transition-colors text-sm font-medium text-neutral-400 hover:text-white">
                  <span className="text-lg">🔍</span> Explore
                </Link>
                <Link href="/me/copies" className="flex items-center gap-4 px-3 py-2.5 rounded-lg hover:bg-neutral-800 transition-colors text-sm font-medium text-neutral-400 hover:text-white mt-6">
                  <span className="text-lg">💿</span> My Collection
                </Link>
              </nav>
              
              <div className="mt-auto pt-6 border-t border-neutral-800">
                <Link href="/login" className="flex items-center gap-3 px-3 py-2 text-sm font-medium text-neutral-400 hover:text-white">
                  <div className="w-8 h-8 rounded-full bg-neutral-800 flex items-center justify-center">👤</div>
                  Sign In
                </Link>
              </div>
            </aside>

            {/* Main Scrollable Content */}
            <main className="flex-1 bg-gradient-to-b from-neutral-900 to-neutral-950 overflow-y-auto relative">
              {children}
            </main>
          </div>
          
          <PlayerBar />
        </PlayerProvider>
      </body>
    </html>
  );
}