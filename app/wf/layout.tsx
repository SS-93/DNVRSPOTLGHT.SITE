import type { Metadata } from "next";
import WfTopBar from "@/components/wireframe/WfTopBar";
import { wfRoutes } from "./_nav";

/**
 * Wireframe shell (AGENTS.awards L2). Grayscale only — `.wf-root` in
 * globals.css re-points the brand primary to a grey so even focus rings stay
 * colourless. Real fonts and type/spacing tokens come from the root layout +
 * globals.css, so proportions are true. Never indexed.
 */
export const metadata: Metadata = {
  title: { default: "Wireframes", template: "%s · Wireframe" },
  robots: { index: false, follow: false },
};

export default function WfLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="wf-root relative isolate flex min-h-screen flex-1 flex-col bg-black text-zinc-100">
      <WfTopBar
        routes={wfRoutes.map(({ id, name, pattern, final }) => ({ id, name, pattern, final }))}
      />
      {children}
    </div>
  );
}
