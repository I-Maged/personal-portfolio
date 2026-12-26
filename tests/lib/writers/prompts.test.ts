import { describe, expect, it } from "vitest";
import {
  ARTICLE_SYSTEM_INSTRUCTION,
  buildArticlePrompt,
} from "@/lib/writers/prompts";
import { writerInput } from "../../helpers/writer";

const titleRule = [
  "at most 90 characters",
  "one complete phrase",
  "never cut mid-word",
  "never ends with an ellipsis",
];

describe("writer prompts", () => {
  it("tells the writer to keep titles short, complete and free of ellipses", () => {
    for (const phrase of titleRule) {
      expect(ARTICLE_SYSTEM_INSTRUCTION).toContain(phrase);
    }
  });

  it("includes the title rule in the article prompt", () => {
    const prompt = buildArticlePrompt(writerInput);

    for (const phrase of titleRule) {
      expect(prompt).toContain(phrase);
    }
  });
});
