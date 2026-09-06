import Link from "next/link";
import Image from "next/image";
import { org, type NavItem } from "@/config/organization";
import MobileNav from "@/components/site/MobileNav";

export default function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-black/90 backdrop-blur">
      <div className="relative flex items-center justify-between px-6 py-4 md:px-10">
        <Link href="/" className="flex items-center gap-3">
          <Image
            src={org.logos.primary}
            alt={org.name}
            width={150}
            height={40}
            priority
            className="h-9 w-auto object-contain"
          />
          <span className="font-mono text-lg font-normal tracking-wide text-ink">{org.name}</span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {org.nav.map((item) => (
            <DesktopNavItem key={item.href} item={item} />
          ))}
        </nav>

        <MobileNav />
      </div>
    </header>
  );
}

function DesktopNavItem({ item }: { item: NavItem }) {
  if (!item.children) {
    return (
      <Link
        href={item.href}
        className="font-mono text-xs uppercase tracking-wider font-medium text-ink-muted transition-colors hover:text-primary"
      >
        {item.label}
      </Link>
    );
  }

  return (
    <div className="group relative">
      <Link
        href={item.href}
        className="font-mono text-xs uppercase tracking-wider font-medium text-ink-muted transition-colors hover:text-primary"
      >
        {item.label}
      </Link>
      <div className="invisible absolute left-1/2 top-full z-10 w-56 -translate-x-1/2 pt-3 opacity-0 transition group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
        <div className="rounded-card border border-line bg-card p-2 shadow-xl">
          {item.children.map((child) => (
            <Link
              key={child.href}
              href={child.href}
              className="block rounded-lg px-3 py-2 font-mono text-xs uppercase tracking-wider font-normal text-ink-muted transition-colors hover:bg-white/5 hover:text-primary"
            >
              {child.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
