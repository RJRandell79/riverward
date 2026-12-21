import { readFileSync, writeFileSync } from "node:fs";
function asset(path) {
  return readFileSync("dist/" + path, "utf8");
}
function standaloneScript(path) {
  let source = asset(path);
  // Vite resolves public images relative to the emitted assets/*.js module.
  for (const name of ["industrial.png", "landscape.png", "water.png", "roads.png", "electricity.png", "vehicles.png"]) {
    const atlas = "../" + name;
    if (!source.includes(atlas))
      throw Error("Missing portable atlas reference for " + name);
    const png = readFileSync("dist/" + name).toString("base64");
    source = source.replaceAll(atlas, "data:image/png;base64," + png);
  }
  return source;
}
const html = asset("index.html")
  .replace(
    /<script [^>]*src="[^"]*\/(assets\/[^"]+)"[^>]*><\/script>/,
    (_, path) =>
      '<script type="module">' +
      standaloneScript(path).replaceAll("</script>", "<\\/script>") +
      "</script>",
  )
  .replace(
    /<link [^>]*href="[^"]*\/(assets\/[^"]+)"[^>]*>/,
    (_, path) => "<style>" + asset(path) + "</style>",
  );
writeFileSync("dist/Riverward.html", html);
