import { boundedJson } from "@/libs/security/auth-core";
import { readRecipePage } from "@/libs/recipe-page";
import { NextResponse } from "next/server";

// Modest per-instance ceiling for this public, deterministic importer.
let count = 0,
  start = Date.now();
export async function POST(req: Request) {
  if (req.headers.get("sec-fetch-site") === "cross-site")
    return NextResponse.json(
      { error: "Use the recipe box to import." },
      { status: 403 },
    );
  if (Date.now() - start >= 60000) {
    count = 0;
    start = Date.now();
  }
  if (count >= 30)
    return NextResponse.json(
      {
        error:
          "Import is busy. Paste the recipe text or try again in a minute.",
      },
      { status: 429 },
    );
  try {
    const body = (await boundedJson(req, 5000)) as { url?: string };
    count++;
    return NextResponse.json(await readRecipePage(body.url));
  } catch {
    return NextResponse.json(
      {
        error:
          "Could not read a recipe from that link. Paste its text or upload the saved page instead.",
      },
      { status: 422 },
    );
  }
}
