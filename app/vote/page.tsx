import type { Metadata } from "next";
import Link from "next/link";
import SiteMenu from "@/components/site/SiteMenu";
import Footer from "@/components/site/Footer";
import { getVotingSeason, getBallot, findParticipantId, getVotedCategoryIds } from "@/lib/server/awards";
import { getProof } from "@/lib/server/verified-session";
import { getSupabaseAdmin } from "@/lib/server/supabase-admin";
import VoteFlow, { type ReturningVoter } from "./VoteFlow";
import SilkWaves from "@/components/ui/silk-waves";

export const metadata: Metadata = {
  title: "Vote",
  description: "Vote for the finalists in the Denver Spotlight Awards.",
};

export const dynamic = "force-dynamic";

/** Public ballot. Functional first; the visual pass comes later. */
export default async function VotePage() {
  const season = await getVotingSeason();

  if (!season) {
    return (
      <>
        <SiteMenu />
        <main className="relative z-10 mx-auto flex min-h-[75vh] max-w-4xl flex-col items-center justify-center px-6 py-24 text-center">
          <h1 className="text-5xl font-extrabold tracking-tight text-white sm:text-6xl md:text-7xl">
            Voting isn&apos;t open
          </h1>
          <p className="mt-6 max-w-2xl text-2xl font-bold leading-snug text-neutral-400 sm:text-3xl">
            Public voting opens once the finalists are announced. Check back soon.
          </p>
          <Link href="/" className="mt-10 text-base font-semibold text-neutral-300 underline underline-offset-4 hover:text-white">
            Back to home
          </Link>
        </main>
        <Footer />
      </>
    );
  }

  const categories = await getBallot(season.id);

  // Returning in the same browser within 30 minutes of verifying: skip the code step.
  let returning: ReturningVoter | null = null;
  const proof = await getProof("email", "vote");
  if (proof) {
    const participantId = await findParticipantId(proof.hash);
    if (participantId) {
      const { data } = (await getSupabaseAdmin()?.from("participants").select("display_name").eq("id", participantId).maybeSingle()) ?? { data: null };
      returning = {
        email: proof.value,
        name: (data?.display_name as string | null) ?? null,
        votedCategoryIds: await getVotedCategoryIds(participantId, season.id),
      };
    }
  }

  return (
    <>
      <SiteMenu />
      <main className="relative z-10 mx-auto min-h-screen max-w-3xl px-4 py-16">
        <div className="pointer-events-none fixed inset-0 -z-10 h-full w-full">
          <SilkWaves opacity={0.45} speed={0.7} scale={3} />
        </div>
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-neutral-500">Public vote</p>
        <h1 className="mt-2 text-3xl font-semibold text-white">{season.name}</h1>
        <p className="mt-2 text-sm text-neutral-400">One pick per category. Verify your email to vote; votes are final.</p>
        <div className="mt-8">
          <VoteFlow seasonName={season.name} categories={categories} returning={returning} />
        </div>
      </main>
      <Footer />
    </>
  );
}
