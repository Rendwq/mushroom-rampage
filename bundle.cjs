// Bundle the local game as one offline HTML file. Requires only Node.js.
const fs = require("node:fs");
const read = (name) => fs.readFileSync(__dirname + "/" + name, "utf8");
let page = read("index.html")
  .replace(/<link rel="stylesheet" href="style\.css"\s*\/?\s*>/, () => "<style>" + read("style.css") + "</style>")
  .replace(/<script src="([^"]+)"><\/script>/g, (_, file) => "<script>" + read(file) + "</script>");
for (const file of ["forest.png", "ground.png"]) {
  const contents = fs.readFileSync(__dirname + "/" + file).toString("base64");
  page = page.replaceAll(file, "data:image/png;base64," + contents);
}
if (page.includes('<link rel="stylesheet"') || page.includes('<script src=') || page.split('data:image/png;base64,').length!==3) throw new Error("External asset left in bundle");
fs.writeFileSync(__dirname + "/蘑菇大暴走.html", page);
