import { describe, expect, it } from "vitest";
import { parseListingParams, toSearchParams } from "@/server/catalog/params";

describe("listing URL params", () => {
  it("accepts comma lists and repeated params, drops unknown values", () => {
    const f = parseListingParams({ fabric: ["silk,cotton", "plastic"], color: "red", sort: "price_asc", page: "2" });
    expect(f.fabric).toEqual(["cotton", "silk"]);
    expect(f.color).toEqual(["red"]);
    expect(f.sort).toBe("price_asc");
    expect(f.page).toBe(2);
  });

  it("rejects hostile values", () => {
    const f = parseListingParams({ min: "-5", max: "1e9", page: "0", sort: "drop table", q: "x".repeat(500) });
    expect(f.min).toBeNull();
    expect(f.max).toBeNull();
    expect(f.page).toBe(1);
    expect(f.sort).toBe("relevance");
    expect(f.q.length).toBe(80);
  });

  it("defaults relevance only when searching", () => {
    expect(parseListingParams({}).sort).toBe("newest");
    expect(parseListingParams({ sort: "relevance" }).sort).toBe("newest");
    expect(parseListingParams({ q: "jamdani" }).sort).toBe("relevance");
  });

  it("serialises canonically so equal filters produce equal URLs", () => {
    const a = toSearchParams(parseListingParams({ fabric: "silk,cotton", sort: "newest" })).toString();
    const b = toSearchParams(parseListingParams({ fabric: ["cotton", "silk"] })).toString();
    expect(a).toBe(b);
    expect(a).toBe("fabric=cotton%2Csilk");
  });
});
