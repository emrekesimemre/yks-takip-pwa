import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

export function load(path, dependencies, extension = ".ts") {
  const code = readFileSync(
    new URL("../" + path + extension, import.meta.url),
    "utf8",
  );
  const { outputText } = ts.transpileModule(code, {
    fileName: path + extension,
    compilerOptions: {
      jsx: ts.JsxEmit.ReactJSX,
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const exports = {};
  const resolve = (key) => {
    assert.ok(Object.hasOwn(dependencies, key), "Unmocked import " + key);
    return dependencies[key];
  };
  new Function("exports", "require", outputText)(exports, resolve);
  return exports;
}
