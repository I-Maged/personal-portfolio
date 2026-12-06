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

const incomplete = "The writing model returned an incomplete article";

function draft(overrides: Record<string, unknown> = {}) {
  return JSON.stringify({
    title: "A new runtime feature",
    summary: "A short explanation of the release.",
    content: "The feature reduces startup work. [1]",
    sources: [{ title: "Runtime update", url: "https://example.com/runtime" }],
    ...overrides,
  });
}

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
      sources: [
        { title: "Unverified", url: "https://untrusted.example/story" },
      ],
    });

    expect(() => parseArticleDraft(raw, citations)).toThrow(
      "Article contains a source that was not returned by web search",
    );
  });

  it("rejects malformed or empty article data", () => {
    expect(() => parseArticleDraft("not json", citations)).toThrow(
      "The writing model returned invalid JSON",
    );
    expect(() => parseArticleDraft("{}", citations)).toThrow(incomplete);
    expect(() => parseArticleDraft("[]", citations)).toThrow(incomplete);
    expect(() => parseArticleDraft(null, citations)).toThrow(
      "The writing model returned invalid JSON",
    );
    expect(() => parseArticleDraft(undefined, citations)).toThrow(
      "The writing model returned invalid JSON",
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

  it("trims surrounding whitespace from article fields and source titles", () => {
    expect(
      parseArticleDraft(
        draft({
          title: "  A new runtime feature  ",
          summary: "  A short explanation of the release.  ",
          content: "  The feature reduces startup work. [1]  ",
          sources: [
            { title: "  Runtime update  ", url: "https://example.com/runtime" },
          ],
        }),
        citations,
      ),
    ).toEqual({
      title: "A new runtime feature",
      summary: "A short explanation of the release.",
      content: "The feature reduces startup work. [1]",
      sources: [
        { title: "Runtime update", url: "https://example.com/runtime" },
      ],
    });
  });

  it("enforces field and source-count limits", () => {
    expect(() =>
      parseArticleDraft(draft({ title: "t".repeat(181) }), citations),
    ).toThrow(incomplete);
    expect(() =>
      parseArticleDraft(draft({ summary: "s".repeat(501) }), citations),
    ).toThrow(incomplete);
    expect(() =>
      parseArticleDraft(draft({ content: "   " }), citations),
    ).toThrow(incomplete);
    expect(() => parseArticleDraft(draft({ sources: [] }), citations)).toThrow(
      incomplete,
    );
    expect(() =>
      parseArticleDraft(
        draft({
          sources: Array.from({ length: 9 }, (_, index) => ({
            title: `Source ${index}`,
            url: `https://example.com/runtime/${index}`,
          })),
        }),
        citations,
      ),
    ).toThrow(incomplete);
  });

  it("rejects malformed sources and over-long source titles", () => {
    expect(() =>
      parseArticleDraft(draft({ sources: [null] }), citations),
    ).toThrow(incomplete);
    expect(() =>
      parseArticleDraft(
        draft({ sources: [{ url: "https://example.com/runtime" }] }),
        citations,
      ),
    ).toThrow(incomplete);
    expect(() =>
      parseArticleDraft(
        draft({ sources: [{ title: "Runtime update" }] }),
        citations,
      ),
    ).toThrow(incomplete);
    expect(() =>
      parseArticleDraft(
        draft({
          sources: [
            { title: "t".repeat(301), url: "https://example.com/runtime" },
          ],
        }),
        citations,
      ),
    ).toThrow(incomplete);
  });

  it("rejects non-http(s) or malformed source URLs", () => {
    for (const url of [
      "javascript:alert(1)",
      "mailto:someone@example.com",
      "ftp://example.com/file",
      "not a url",
    ]) {
      expect(() =>
        parseArticleDraft(
          draft({ sources: [{ title: "Runtime update", url }] }),
          [
            {
              type: "url_citation",
              url_citation: { title: "Runtime update", url },
            },
          ],
        ),
      ).toThrow(incomplete);
    }
  });

  it("rejects duplicate sources after URL normalization", () => {
    expect(() =>
      parseArticleDraft(
        draft({
          content: "First claim. [1] Second claim. [2]",
          sources: [
            { title: "Runtime update", url: "https://example.com/runtime" },
            {
              title: "Runtime update again",
              url: "https://example.com/runtime",
            },
          ],
        }),
        [...citations, ...citations],
      ),
    ).toThrow("The writing model returned duplicate sources");
  });

  it("ignores unrelated and malformed annotations but accepts valid citations", () => {
    const annotations = [
      null,
      { type: "web_search" },
      { type: "url_citation" },
      {
        type: "url_citation",
        url_citation: { title: "Bad", url: "ftp://example.com/file" },
      },
      ...citations,
    ];

    expect(
      parseArticleDraft(
        draft({
          content: "First claim. [1] Second claim. [2]",
          sources: [
            { title: "Runtime update", url: "https://example.com/runtime" },
            { title: "Release notes", url: "https://example.com/releases" },
          ],
        }),
        annotations,
      ),
    ).toMatchObject({
      content: "First claim. [1] Second claim. [2]",
      sources: [
        { title: "Runtime update", url: "https://example.com/runtime" },
        { title: "Release notes", url: "https://example.com/releases" },
      ],
    });
  });

  it("treats non-array annotations as no verified citations", () => {
    expect(() => parseArticleDraft(draft(), {})).toThrow(
      "Article contains a source that was not returned by web search",
    );
  });

  it("requires at least one numbered citation in the content", () => {
    expect(() =>
      parseArticleDraft(draft({ content: "No citations here." }), citations),
    ).toThrow("Article cites a source that is not listed");
  });
});
