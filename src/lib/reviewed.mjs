// Keep this list explicit. Adding a component requires source and fallback review.
const reviewed = new Map([
  [
    "SoftmaxStudy",
    {
      source: "@components/SoftmaxStudy.astro",
      attributes: { instance: /^(simplex|temperature)$/ },
    },
  ],
  [
    "Demo",
    {
      source: "@components/Demo.astro",
      attributes: { instance: /^[a-z][a-z0-9-]{0,19}$/ },
    },
  ],
]);
export function articlePolicy() {
  const imports = new Set(),
    instances = new Set();
  return (node) => {
    if (node.type === "mdxjsEsm") {
      for (const [name, rule] of reviewed) {
        if (
          node.value.trim() ===
            "import " + name + ' from "' + rule.source + '"' &&
          !imports.has(name)
        ) {
          imports.add(name);
          return;
        }
      }
    }
    if (node.type.startsWith("mdxJsx")) {
      if (
        ["figure", "figcaption"].includes(node.name) &&
        !node.attributes.length
      )
        return;
      const rule = reviewed.get(node.name);
      if (
        rule &&
        imports.has(node.name) &&
        node.type === "mdxJsxFlowElement" &&
        !node.children.length
      ) {
        const values = new Map();
        for (const a of node.attributes) {
          if (
            a.type !== "mdxJsxAttribute" ||
            typeof a.value !== "string" ||
            values.has(a.name) ||
            !Object.hasOwn(rule.attributes, a.name) ||
            !rule.attributes[a.name].test(a.value)
          )
            throw Error("Unapproved component attribute");
          values.set(a.name, a.value);
        }
        const id = values.get("instance");
        if (
          values.size !== Object.keys(rule.attributes).length ||
          !id ||
          instances.has(id)
        )
          throw Error("Missing or duplicate component instance");
        instances.add(id);
        return;
      }
    }
    throw Error("Unapproved MDX syntax");
  };
}
