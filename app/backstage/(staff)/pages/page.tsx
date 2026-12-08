import { requireStaff } from "@/lib/server/auth";
import { getAllPageCopy } from "@/lib/actions/page-copy";
import PageCopyManager from "./PageCopyManager";

export const dynamic = "force-dynamic";

export default async function BackstagePagesPage() {
  await requireStaff("content");
  const copyMap = await getAllPageCopy();
  return <PageCopyManager copyMap={copyMap} />;
}
