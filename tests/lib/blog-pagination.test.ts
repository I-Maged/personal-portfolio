import { describe, expect, it } from "vitest";
import {
  clampPage,
  getPageCount,
  getPaginationItems,
  parseBlogPageParam,
} from "@/lib/blog/pagination";

describe("blog pagination helpers", () => {
  describe("parseBlogPageParam", () => {
    it.each([
      [undefined, 1],
      ["", 1],
      ["abc", 1],
      ["2.5", 1],
      [["1", "2"], 1],
      ["2", 2],
      [" 3 ", 3],
      ["0", 0],
      ["-1", -1],
      ["99", 99],
    ])("parses %j as %i", (value, expected) => {
      expect(parseBlogPageParam(value)).toBe(expected);
    });
  });

  describe("clampPage", () => {
    it.each([
      [0, 6, 1],
      [-1, 6, 1],
      [1, 6, 1],
      [6, 6, 6],
      [99, 6, 6],
      [2, 0, 1],
    ])(
      "clamps page %i into a %i-page collection",
      (page, pageCount, expected) => {
        expect(clampPage(page, pageCount)).toBe(expected);
      },
    );
  });

  describe("getPageCount", () => {
    it.each([
      [0, 0],
      [1, 1],
      [8, 1],
      [9, 2],
      [44, 6],
    ])("returns the page count for %i articles", (total, expected) => {
      expect(getPageCount(total, 8)).toBe(expected);
    });
  });

  describe("getPaginationItems", () => {
    it("returns every page when there are at most seven pages", () => {
      expect(getPaginationItems(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    });

    it("returns no items for an empty collection", () => {
      expect(getPaginationItems(1, 0)).toEqual([]);
    });

    it("shows the first pages and an ellipsis near the start", () => {
      expect(getPaginationItems(1, 10)).toEqual([
        1,
        2,
        3,
        4,
        5,
        "ellipsis",
        10,
      ]);
    });

    it("shows a centered window with ellipses in the middle", () => {
      expect(getPaginationItems(6, 10)).toEqual([
        1,
        "ellipsis",
        5,
        6,
        7,
        "ellipsis",
        10,
      ]);
    });

    it("shows the last pages and an ellipsis near the end", () => {
      expect(getPaginationItems(10, 10)).toEqual([
        1,
        "ellipsis",
        6,
        7,
        8,
        9,
        10,
      ]);
    });
  });
});
