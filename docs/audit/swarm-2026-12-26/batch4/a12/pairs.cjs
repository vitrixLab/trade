// Transpile the original TS modules in memory. No web server or bundler.
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const root = path.resolve(process.argv[2]);
const ts = require(path.resolve(process.argv[3], "typescript"));
const modules = new Map();
for (const name of ["spot-prices", "chart-data", "paper-scenario"]) {
  const source = fs.readFileSync(path.resolve(root, "frontend/lib", name + ".ts"), "utf8");
  const output = ts.transpileModule(source, { compilerOptions: {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS
  } }).outputText;
  const exports = {};
  Function("exports", "require", output)(exports, key => {
    assert(modules.has(key));
    return modules.get(key);
  });
  modules.set("./" + name, exports);
}
const { chartPairs } = modules.get("./chart-data");
const { scenario } = modules.get("./paper-scenario");
const py = fs.readFileSync(path.resolve(root, "backend/app/api/v1/endpoints/paper_scenarios.py"), "utf8");
const pairs = [...py.match(/Pair = Literal\[([^\]]+)\]/)[1].matchAll(/"([A-Z]+)"/g)].map(m => m[1]);
assert.equal(chartPairs.length, 16);
assert.deepEqual(chartPairs.map(p => p.symbol).sort(), pairs.sort());
for (const { symbol } of chartPairs) {
  const s = scenario(symbol);
  assert.equal(s.symbol, symbol);
  assert.equal((s.closes[1] * s.size).toFixed(2), "450.00");
  assert.equal(s.gross.toFixed(2), "1.00");
  assert.equal(s.fees.toFixed(3), "0.901");
  assert.equal(s.net.toFixed(3), "0.099");
}
console.log(process.version, ts.version, chartPairs.length, "synthetic pairs match API, 450.00 entry, 1.00 gross, 0.901 fees, 0.099 net");
