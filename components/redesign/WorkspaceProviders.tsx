"use client";
import { usePathname } from "next/navigation";
import UpgradeModalProvider from "@/components/providers/UpgradeModalProvider";
export default function WorkspaceProviders({
  children,
}: {
  children: React.ReactNode;
}) {
  const path = usePathname();
  if (
    process.env.NEXT_PUBLIC_KITCHEN_MODE === "guest" &&
    path !== "/try" &&
    !path.startsWith("/design-preview/")
  )
    return null;
  return path === "/try" || path.startsWith("/design-preview/") ? (
    <>{children}</>
  ) : (
    <UpgradeModalProvider>{children}</UpgradeModalProvider>
  );
}
