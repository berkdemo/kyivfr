import fs from "node:fs";
const files = {};
for (const name of [
  "index.html",
  "stories.js",
  "app.js",
  "live.js",
  "editorial.css",
  "fonts.css",
  ...fs
    .readdirSync("media")
    .filter((n) => n.endsWith(".webp"))
    .map((n) => "media/" + n),
]) {
  const mime = {
    html: "text/html; charset=utf-8",
    css: "text/css",
    js: "text/javascript",
    webp: "image/webp",
  }[name.split(".").pop()];
  files["/" + name] = [mime, fs.readFileSync(name).toString("base64")];
}
fs.mkdirSync("dist/server", { recursive: true });
fs.writeFileSync(
  "dist/server/index.js",
  fs.readFileSync("worker.mjs", "utf8") +
    "\nconst files=" +
    JSON.stringify(files),
);
