import ResetForm from "./ResetForm";

export default async function BackstageResetPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; code?: string; step?: string }>;
}) {
  const sp = await searchParams;
  return <ResetForm initialEmail={sp.email} initialCode={sp.code} initialStep={sp.step} />;
}
