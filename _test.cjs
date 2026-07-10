const fs = require("fs");
const content = Buffer.concat([
  Buffer.from(String.fromCharCode(35,32,82,97,105,108,84,101,108,32,84,65,47,68,65,32,71,101,110,101,114,97,116,111,114,10,10), "utf-8"),
  Buffer.from("[![Public Library](https://img.shields.io/badge/status-public%20library-green)](https://github.com/mohitmngl/railtel-ta-da-generator)", "utf-8"),
  Buffer.from("

", "utf-8")
]);
fs.writeFileSync("_readme_test.md", content);
console.log("done");