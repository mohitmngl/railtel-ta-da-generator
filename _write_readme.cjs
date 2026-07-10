const fs = require("fs");
const b1 = Buffer.from("# RailTel TA/DA Generator

", "utf-8");
const b2 = Buffer.from("[![Public Library](https://img.shields.io/badge/status-public%20library-green)](https://github.com/mohitmngl/railtel-ta-da-generator)

", "utf-8");
const b3 = Buffer.from("A comprehensive web-based application.

", "utf-8");
const out = Buffer.concat([b1, b2, b3]);
fs.writeFileSync("_readme_out.md", out);
console.log("done", out.length);