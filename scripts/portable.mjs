import { readFileSync, writeFileSync } from "node:fs";
function asset(path) {
  return readFileSync("dist/" + path, "utf8");
}
function standaloneScript(path) {
  const source = asset(path);
  // Vite resolves public images relative to the emitted assets/*.js module.
  const atlas = "../industrial.png";
  if (!source.includes(atlas))
    throw Error("Missing industrial atlas reference in portable build");
  const png = readFileSync("dist/industrial.png").toString("base64");
  return source.replaceAll(atlas, "data:image/png;base64," + png);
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
