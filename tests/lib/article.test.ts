import { describe, expect, it } from "vitest";
import { parseArticleDraft } from "@/lib/blog/article";

const citations = [
  {
    type: "url_citation",
    url_citation: {
      title: "Runtime update",
      url: "https://example.com/runtime",
    },
  },
  {
    type: "url_citation",
    url_citation: {
      title: "Release notes",
      url: "https://example.com/releases",
    },
  },
];

describe("parseArticleDraft", () => {
  it("accepts only sources present in the search citations", () => {
    const raw = JSON.stringify({
      title: "A new runtime feature",
      summary: "A short explanation of the release.",
      content: "The feature reduces startup work. [1]",
      sources: [
        { title: "Runtime update", url: "https://example.com/runtime" },
      ],
    });

    expect(parseArticleDraft(raw, citations)).toEqual({
      title: "A new runtime feature",
      summary: "A short explanation of the release.",
      content: "The feature reduces startup work. [1]",
      sources: [
        { title: "Runtime update", url: "https://example.com/runtime" },
      ],
    });
  });

  it("rejects a source URL that was not returned by web search", () => {
    const raw = JSON.stringify({
      title: "A new runtime feature",
      summary: "A short explanation of the release.",
      content: "The feature reduces startup work. [1]",
      sources: [{ title: "Unverified", url: "https://untrusted.example/story" }],
    });

    expect(() => parseArticleDraft(raw, citations)).toThrow(
      "Article contains a source that was not returned by web search",
    );
  });

  it("rejects malformed or empty article data", () => {
    expect(() => parseArticleDraft("not json", citations)).toThrow(
      "The writing model returned invalid JSON",
    );
    expect(() => parseArticleDraft("{}", citations)).toThrow(
      "The writing model returned an incomplete article",
    );
  });

  it("rejects citation numbers that do not point to a listed source", () => {
    const raw = JSON.stringify({
      title: "A new runtime feature",
      summary: "A short explanation of the release.",
      content: "The feature reduces startup work. [2]",
      sources: [
        { title: "Runtime update", url: "https://example.com/runtime" },
      ],
    });

    expect(() => parseArticleDraft(raw, citations)).toThrow(
      "Article cites a source that is not listed",
    );
  });
});
