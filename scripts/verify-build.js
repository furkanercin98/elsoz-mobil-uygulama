const fs = require("fs");

const required = ["index.html", "styles.css", "app.js", "manifest.webmanifest", "icon.svg"];
const missing = required.filter((file) => !fs.existsSync(file));

if (missing.length) {
  console.error(`Eksik dosya: ${missing.join(", ")}`);
  process.exit(1);
}

console.log("ElSöz mobil uygulaması dosyaları doğrulandı.");
