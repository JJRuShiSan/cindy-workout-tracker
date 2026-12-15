import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { isDebugSearch, useDebugMode } from "./use-debug-mode";

function Probe() {
  return createElement("span", null, useDebugMode() ? "debug" : "normal");
}

describe("useDebugMode", () => {
  it("is off on the server and during hydration, so normal pages never show the debug tools", () => {
    expect(renderToString(createElement(Probe))).toContain("normal");
  });
});

describe("isDebugSearch", () => {
  it("is true only for debug=1", () => {
    expect(isDebugSearch("?debug=1")).toBe(true);
    expect(isDebugSearch("?a=b&debug=1")).toBe(true);
    expect(isDebugSearch("?debug=0")).toBe(false);
    expect(isDebugSearch("?debug")).toBe(false);
    expect(isDebugSearch("")).toBe(false);
  });
});
