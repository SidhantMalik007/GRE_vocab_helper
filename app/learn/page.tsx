import { LearnClient } from "@/components/LearnClient";

export default function LearnPage({
  searchParams,
}: {
  searchParams: { set?: string; mode?: "redo" };
}) {
  const setId = searchParams.set ? parseInt(searchParams.set) : 1;
  const mode = searchParams.mode || "default";

  return <LearnClient setId={setId} mode={mode} />;
}
