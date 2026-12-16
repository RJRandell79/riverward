import { readFileSync, writeFileSync } from "node:fs";
function asset(path) {
  return readFileSync("dist/" + path, "utf8");
}
const html = asset("index.html")
  .replace(
    /<script [^>]*src="[^"]*\/(assets\/[^"]+)"[^>]*><\/script>/,
    (_, path) =>
      '<script type="module">' +
      asset(path).replaceAll("</script>", "<\\/script>") +
      "</script>",
  )
  .replace(
    /<link [^>]*href="[^"]*\/(assets\/[^"]+)"[^>]*>/,
    (_, path) => "<style>" + asset(path) + "</style>",
  );
writeFileSync("dist/Riverward.html", html);
