import { importRecipe } from "./recipe-import";

const publishers = new Set([
  "www.budgetbytes.com",
  "budgetbytes.com",
  "www.allrecipes.com",
  "www.simplyrecipes.com",
  "www.loveandlemons.com",
  "cookieandkate.com",
  "www.spendwithpennies.com",
  "www.recipetineats.com",
  "www.bbcgoodfood.com",
  "www.skinnytaste.com",
  "www.seriouseats.com",
  "pinchofyum.com",
]);
export function recipeURL(value: unknown) {
  if (typeof value !== "string" || value.length > 2000)
    throw Error("Invalid address");
  const url = new URL(value);
  if (
    url.protocol !== "https:" ||
    url.port ||
    url.username ||
    url.password ||
    !publishers.has(url.hostname) ||
    url.pathname === "/"
  )
    throw Error("Unsupported address");
  url.search = "";
  url.hash = "";
  return url;
}
export async function readRecipePage(value: unknown, request = fetch) {
  let url = recipeURL(value);
  const signal = AbortSignal.timeout(9000);
  for (let i = 0; i < 4; i++) {
    const response = await request(url, {
      headers: { Accept: "text/html" },
      redirect: "manual",
      cache: "no-store",
      signal,
    });
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      await response.body?.cancel();
      const next = response.headers.get("location");
      if (!next) break;
      url = recipeURL(new URL(next, url).href);
      continue;
    }
    const max = 2500000;
    if (
      !response.ok ||
      !response.body ||
      !response.headers
        .get("content-type")
        ?.toLowerCase()
        .startsWith("text/html") ||
      Number(response.headers.get("content-length")) > max
    ) {
      await response.body?.cancel();
      break;
    }
    const reader = response.body.getReader(),
      decoder = new TextDecoder();
    let size = 0,
      html = "";
    while (true) {
      const { done, value: chunk } = await reader.read();
      if (done) break;
      size += chunk.length;
      if (size > max) {
        await reader.cancel();
        throw Error("File too large");
      }
      html += decoder.decode(chunk, { stream: true });
    }
    const source = html + decoder.decode();
    if (!source.toLowerCase().includes("application/ld+json")) break;
    const recipe = importRecipe(source);
    return { ...recipe, description: url.href };
  }
  throw Error("No structured recipe");
}
