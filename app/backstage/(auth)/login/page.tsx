import LoginForm from "./LoginForm";

export default async function BackstageLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; reset?: string; reason?: string }>;
}) {
  const sp = await searchParams;
  const notice =
    sp.reset === "1" ? "Password updated. Sign in with your new password."
    : sp.reason === "unconfigured" ? "Backstage isn't connected to the database yet."
    : undefined;
  return <LoginForm next={sp.next} notice={notice} />;
}
