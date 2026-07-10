const fs = require("fs");
const b1 = Buffer.from([35,32,82,97,105,108,84,101,108,32,84,65,47,68,65,32,71,101,110,101,114,97,116,111,114]);
const b2 = Buffer.from([10,10]);
fs.writeFileSync("_r.md", Buffer.concat([b1, b2]));
console.log("done");