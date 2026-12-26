import rss from "@astrojs/rss";
import { catalog, url } from "../lib/catalog";
import type { APIRoute } from "astro";
export const GET: APIRoute = async ({ site }) =>
  rss({
    site: site!,
    title: "MyLogits",
    description: "Independent technical writing on mathematics and AI.",
    items: (await catalog()).map((e) => ({
      title: e.data.title,
      description: e.data.summary,
      pubDate: new Date(e.data.published),
      link: url(e),
    })),
  });
