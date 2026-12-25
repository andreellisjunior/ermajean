export const metadata = { robots: { index: false, follow: false } };
import Workspace from "@/components/redesign/Workspace";
import { WorkspaceData } from "@/components/redesign/workspace-data";
import { notFound } from "next/navigation";
import { recipes } from "@/components/redesign/examples";
export default async function Page({
  params,
}: {
  params: Promise<{ screen: string }>;
}) {
  if (
    !["kitchen", "recipes", "recipe", "plan", "shop"].includes(
      (await params).screen,
    )
  )
    notFound();
  const data: WorkspaceData = {
    preview: true,
    userId: "preview",
    profile: { name: "Jordan", email: "", has_access: false },
    recipes,
    meals: [
      {
        id: "m1",
        date: "2026-09-21",
        meal_type: "Dinner",
        recipe_id: "demo-chicken",
      },
      {
        id: "m2",
        date: "2026-09-23",
        meal_type: "Dinner",
        recipe_id: "demo-bowl",
      },
      {
        id: "m3",
        date: "2026-09-25",
        meal_type: "Dinner",
        recipe_id: "demo-pasta",
      },
    ],
  };
  return (
    <Workspace
      view={
        (await params).screen as
          | "kitchen"
          | "recipes"
          | "recipe"
          | "plan"
          | "shop"
      }
      data={data}
      recipeId="demo-chicken"
    />
  );
}
