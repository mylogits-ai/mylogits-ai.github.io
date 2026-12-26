import { articlePolicy } from "./reviewed.mjs";
import { unified } from "unified";
import parse from "remark-parse";
import mdx from "remark-mdx";
import math from "remark-math";
import gfm from "remark-gfm";
import { visit } from "unist-util-visit";
import katex from "katex";
export function examine(body, isMdx) {
  const processor = unified().use(parse).use(math).use(gfm);
  if (isMdx) processor.use(mdx);
  const tree = processor.parse(body);
  const checkMdx = articlePolicy();
  let words = 0;
  visit(tree, (node) => {
    if (node.type === "text") {
      // Parsed text has already lost Markdown escapes. Inspect its original slice.
      const raw = body.slice(
        node.position.start.offset,
        node.position.end.offset,
      );
      if (
        /(^|[^\\])(?:\\\\)*\$(?!\d+(?:[.,]\d+)*(?=\s*(?:[a-zA-Z]|[.,;!?)]|$)))/.test(
          raw,
        )
      )
        throw Error("Unpaired math delimiter");
      words += node.value.trim().split(/\s+/).filter(Boolean).length;
    }
    if (node.type === "math" || node.type === "inlineMath") {
      if (
        node.type === "math" &&
        !body
          .slice(node.position.start.offset, node.position.end.offset)
          .trim()
          .match(/\n[ \t]*\$\$[ \t]*$/)
      )
        throw Error("Unclosed math");
      katex.renderToString(node.value, {
        throwOnError: true,
        trust: false,
        strict: "error",
      });
    }
    if (node.type === "html") throw Error("Raw HTML disabled");
    if (node.type.startsWith("mdx")) checkMdx(node);
    if (node.url !== undefined && !/^(https:\/\/|\/(?!\/)|#)/.test(node.url))
      throw Error("Use site-root or HTTPS links");
    if (node.url && /(?:\.\.|%2e|%2f|\\)/i.test(node.url))
      throw Error("Unsafe path");
    if (node.type === "image" && (!node.alt || !node.url.startsWith("/")))
      throw Error("Missing alt");
  });
  if (!words) throw Error("Missing prose");
  return Math.max(1, Math.ceil(words / 200));
}
