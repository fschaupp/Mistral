const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const appDir = path.join(__dirname, "..");
let failures = 0;
const ok = (msg) => console.log("OK: " + msg);
const fail = (msg) => { failures++; console.error("FAIL: " + msg); };

const required = ["index.html", "styles.css", "app.js", "data.js", "sample-import.csv", "README.md"];
required.forEach((f) => fs.existsSync(path.join(appDir, f)) ? ok("exists " + f) : fail("missing " + f));

["app.js", "data.js"].forEach((f) => {
  const r = spawnSync(process.execPath, ["--check", path.join(appDir, f)], { encoding: "utf8" });
  if (r.status === 0) ok("syntax " + f); else fail("syntax " + f + ": " + r.stderr.trim());
});

const data = require(path.join(appDir, "data.js"));
const TF = new Set(["B", "D", "A", "VAR"]);
const PR = new Set(["U", "M", "F"]);
let dataBad = 0;
data.forEach((el, i) => {
  ["symbol", "name", "region", "meaning"].forEach((k) => { if (!el[k]) { fail("entry " + i + " missing " + k); dataBad++; } });
  if (!(el.stress >= 1 && el.stress <= 5)) { fail("entry " + i + " bad stress"); dataBad++; }
  if (!TF.has(String(el.timeframe).toUpperCase())) { fail("entry " + i + " bad timeframe " + el.timeframe); dataBad++; }
  if (!PR.has(el.propensity)) { fail("entry " + i + " bad propensity " + el.propensity); dataBad++; }
  ["confirming", "amplifying", "micro", "variable"].forEach((k) => { if (!Array.isArray(el[k])) { fail("entry " + i + " " + k + " not array"); dataBad++; } });
});
if (new Set(data.map((e) => e.symbol)).size !== data.length) { fail("duplicate symbols"); dataBad++; }
if (!dataBad) ok("data.js schema valid (" + data.length + " entries, unique symbols)");

const html = fs.readFileSync(path.join(appDir, "index.html"), "utf8");
const appjs = fs.readFileSync(path.join(appDir, "app.js"), "utf8");
const css = fs.readFileSync(path.join(appDir, "styles.css"), "utf8");

[...appjs.matchAll(/getElementById\("([^"]+)"\)/g)].forEach((m) => {
  if (html.includes('id="' + m[1] + '"')) ok("html has id " + m[1]); else fail("html missing id " + m[1]);
});
[...html.matchAll(/(?:src|href)="([^"]+)"/g)].forEach((m) => {
  if (/^https?:/.test(m[1])) return;
  const p = m[1].split("?")[0];
  if (fs.existsSync(path.join(appDir, p))) ok("ref exists " + p); else fail("missing referenced file " + p);
});
html.includes('name="viewport"') ? ok("viewport meta present") : fail("viewport meta missing");
html.includes(".overlay[hidden]") ? ok("inline overlay[hidden] guard present in index.html") : fail("index.html missing inline .overlay[hidden] guard");
/@media[^{]+max-width/.test(css) ? ok("mobile media query present in styles.css") : fail("no mobile media query in styles.css");
/\.overlay\[hidden\]\s*{\s*display:\s*none/.test(css) ? ok("overlay[hidden] guard present (modal hidden by default)") : fail("styles.css missing .overlay[hidden] display:none guard");
const open = (css.match(/{/g) || []).length;
const close = (css.match(/}/g) || []).length;
open === close ? ok("css braces balanced") : fail("css braces unbalanced: " + open + " open vs " + close + " close");

if (failures) { console.error("VALIDATION FAILED (" + failures + " failure(s))"); process.exit(1); }
console.log("ALL VALIDATION CHECKS PASSED");
