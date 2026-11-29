import type { Metadata } from "next";
import Link from "next/link";
import { org } from "@/config/organization";

export const metadata: Metadata = {
  title: "Backstage",
  robots: { index: false, follow: false },
};

/** Signed-out Backstage pages: sign in, reset password, accept invite. */
export default function BackstageAuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative z-10 flex min-h-screen items-center justify-center bg-black px-4 py-16">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <Link href="/" className="font-mono text-xs uppercase tracking-[0.2em] text-neutral-500 hover:text-neutral-300">
            {org.name}
          </Link>
          <h1 className="mt-2 text-2xl font-semibold text-white">Backstage</h1>
        </div>
        {children}
      </div>
    </main>
  );
}
