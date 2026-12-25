import { createClient } from "@/libs/supabase/server";
import { redirect } from "next/navigation";
import PublicLanding from "@/components/redesign/PublicLanding";

export default async function Index() {
  if (process.env.NEXT_PUBLIC_KITCHEN_MODE === "guest")
    return <PublicLanding />;
  const {
    data: { user },
  } = await (await createClient()).auth.getUser();
  if (user) redirect("/kitchen");
  return <PublicLanding />;
}
