const fs = require("fs");
const path = require("path");

const appDir = path.join(__dirname, "..");
const idsUsed = [...fs.readFileSync(path.join(appDir, "app.js"), "utf8").matchAll(/getElementById\("([^"]+)"\)/g)].map((m) => m[1]);
const html = fs.readFileSync(path.join(appDir, "index.html"), "utf8");
const idsInHtml = [...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
const missing = idsUsed.filter((id) => !idsInHtml.includes(id));
if (missing.length) { console.error("MISSING IDS IN HTML:", missing); process.exit(1); }
console.log("OK: all", idsUsed.length, "getElementById ids exist in index.html");

const data = require(path.join(appDir, "data.js"));

const els = {};
function makeEl(id) {
  return {
    id, value: "", innerHTML: "", textContent: "", hidden: false, files: null,
    className: "", dataset: {}, children: [], listeners: {},
    addEventListener(ev, fn) { this.listeners[ev] = fn; },
    setAttribute() {}, appendChild(c) { this.children.push(c); }, click() {}, focus() {}, select() {}
  };
}
global.document = {
  getElementById(id) { return els[id] || (els[id] = makeEl(id)); },
  createElement() { return makeEl("el"); },
  createDocumentFragment() { return { children: [], appendChild(c) { this.children.push(c); } }; },
  addEventListener() {},
  body: { classList: { add() {}, remove() {} } },
  activeElement: { tagName: "BODY" }
};
global.localStorage = { _s: {}, getItem(k) { return this._s[k] || null; }, setItem(k, v) { this._s[k] = v; }, removeItem(k) { delete this._s[k]; } };
global.BTOE_DATA = data;
global.FileReader = class {
  readAsText(file) { this.result = file.content; this.onload(); }
};

eval(fs.readFileSync(path.join(appDir, "app.js"), "utf8"));

const grid = els["grid"];
function lastRenderCount() { return grid.children.length ? grid.children[grid.children.length - 1].children.length : -1; }
if (lastRenderCount() !== data.length) throw new Error("initial render count " + lastRenderCount());
console.log("OK: initial render shows", lastRenderCount(), "cells; count text =", JSON.stringify(els["count"].textContent));

els["q"].value = "fists on table";
els["q"].listeners.input();
if (lastRenderCount() !== 1) throw new Error("search count " + lastRenderCount());
console.log("OK: search ->", lastRenderCount(), "cell;", JSON.stringify(els["count"].textContent));

els["q"].value = "";
els["f-region"].value = "Verbal";
els["f-region"].listeners.change();
const verbal = data.filter((e) => e.region === "Verbal").length;
if (lastRenderCount() !== verbal) throw new Error("region filter count " + lastRenderCount() + " expected " + verbal);
console.log("OK: region=Verbal ->", lastRenderCount(), "cells");
els["f-region"].value = "";
els["f-region"].listeners.change();

let cellClicked = null;
els["grid"].children[els["grid"].children.length - 1].children.forEach((c) => { if (c.dataset.symbol === "Ac") cellClicked = c; });
if (!cellClicked) throw new Error("no cell for Ac");
cellClicked.listeners.click();
if (els["overlay"].hidden !== false) throw new Error("overlay did not open");
if (els["m-name"].textContent !== "Arm Cross") throw new Error("modal name " + els["m-name"].textContent);
console.log("OK: modal opened for", els["m-symbol"].textContent, els["m-name"].textContent, "pos", els["m-pos"].textContent);
els["m-next"].listeners.click();
console.log("OK: next ->", els["m-name"].textContent, "pos", els["m-pos"].textContent);
els["m-close"].listeners.click();
if (els["overlay"].hidden !== true) throw new Error("overlay did not close");
console.log("OK: modal closed");

const csv = fs.readFileSync(path.join(appDir, "sample-import.csv"), "utf8");
els["file-input"].files = [{ name: "sample-import.csv", content: csv }];
els["file-input"].listeners.change();
if (!/Imported 4 behaviors/.test(els["status"].textContent)) throw new Error("import status: " + els["status"].textContent);
if (lastRenderCount() !== 4) throw new Error("post-import render " + lastRenderCount());
console.log("OK: CSV import ->", JSON.stringify(els["status"].textContent), "render", lastRenderCount(), "cells");

els["btn-reset"].listeners.click();
if (lastRenderCount() !== data.length) throw new Error("reset render " + lastRenderCount());
console.log("OK: reset ->", lastRenderCount(), "cells;", JSON.stringify(els["status"].textContent));

console.log("ALL SMOKE TESTS PASSED");
