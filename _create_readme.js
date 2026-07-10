const fs = require("fs");
const content = "# RailTel TA/DA Generator";
fs.writeFileSync("_readme_output.md", content);
console.log("done");