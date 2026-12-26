import { parse, walk } from "css-tree";
import { parseSrcset } from "srcset";
import assert from "node:assert/strict";

export function candidates(value) {
  if (value == null) return [];
  const list = parseSrcset(value, { strict: true });
  assert(list.length, "Empty srcset");
  return list.map((item) => item.url);
}
export function cssResources(source, inline = false) {
  const urls = [];
  const ast = parse(source, {
    context: inline ? "declarationList" : "stylesheet",
    parseCustomProperty: true,
  });
  walk(ast, {
    enter(node) {
      if (node.type === "Url") urls.push(node.value);
      if (node.type === "String") {
        const fn = this.function?.name;
        if (
          this.atrule?.name === "import" ||
          fn === "image-set" ||
          fn === "-webkit-image-set"
        )
          urls.push(node.value);
      }
      if (node.type === "Raw" && /url\s*\(/i.test(node.value))
        throw Error("Unparsed CSS resource");
    },
  });
  return urls.filter(
    (u) => !u.startsWith("#") && !u.startsWith("data:font/woff2;base64,"),
  );
}
