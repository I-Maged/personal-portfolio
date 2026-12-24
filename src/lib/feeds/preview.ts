import type { ArticleDraft } from "@/lib/blog/article";
import { loadRecentCandidates, tryExtractChoices } from "@/lib/feeds/collect";
import type { RelevanceSelector } from "@/lib/feeds/relevance";
import type { FeedSource } from "@/lib/feeds/sources";
import type { WriterInput } from "@/lib/writers/types";

export const NO_UNUSED_CANDIDATES_RESULT =
  "Result: no unused feed items were published in the last 48 hours";
export const ALL_EXTRACTION_FAILED_RESULT =
  "Result: extraction failed for all gate choices";

export type PreviewOptions = {
  feedSources: FeedSource[];
  now: Date;
  fetcher?: typeof fetch;
  loadUsedUrls?: (urls: string[]) => Promise<ReadonlySet<string>>;
  selectRelevantCandidates: RelevanceSelector;
  includeDraft?: boolean;
  generateDraft?: (input: WriterInput) => Promise<ArticleDraft>;
  log?: (line: string) => void;
};

export async function runFeedsPreview(options: PreviewOptions): Promise<0 | 1> {
  const log = options.log ?? console.log;
  const recent = await loadRecentCandidates({
    feedSources: options.feedSources,
    now: options.now,
    fetcher: options.fetcher,
    loadUsedUrls: options.loadUsedUrls,
  });

  log(`Candidates: ${recent.candidates.length}`);

  if (recent.candidates.length === 0) {
    log(NO_UNUSED_CANDIDATES_RESULT);
    return 1;
  }

  const gate = await options.selectRelevantCandidates(recent.candidates);
  log(`\nGate reason: ${gate.reason}`);
  log("Gate choices:");
  if (gate.choices.length === 0) {
    log("  none");
    log(`\nResult: skipped — ${gate.reason}`);
    return 0;
  }

  gate.choices.forEach((item, index) => {
    log(`  ${index + 1}. ${item.title} — ${item.feedName} (${item.url})`);
  });

  const extraction = await tryExtractChoices(gate.choices, {
    fetcher: options.fetcher,
  });
  log("\nExtraction:");
  for (const attempt of extraction.attempts) {
    if (attempt.status === "ok") {
      log(`  ${attempt.item.url} — ok (${attempt.length} chars)`);
    } else {
      log(`  ${attempt.item.url} — failed (${attempt.reason})`);
    }
  }

  if (!extraction.selected) {
    log(`\n${ALL_EXTRACTION_FAILED_RESULT}`);
    for (const attempt of extraction.attempts) {
      if (attempt.status === "failed") {
        log(`  ${attempt.item.url}: ${attempt.reason}`);
      }
    }
    return 1;
  }

  const { item, text } = extraction.selected;
  log(`\nResult: selected ${item.title} (${item.url}), ${text.length} chars`);

  if (options.includeDraft) {
    if (!options.generateDraft) {
      throw new Error(
        "A draft generator is required when draft mode is enabled",
      );
    }

    const draft = await options.generateDraft({
      topic: `${item.title} \u2014 ${item.feedName}`,
      source: {
        title: item.title,
        url: item.url,
        feedName: item.feedName,
        publishedAt: item.publishedAt.toISOString(),
        text,
      },
    });

    log(`Title: ${draft.title}`);
    log(`Summary: ${draft.summary}`);
    log(`Content:\n${draft.content}`);
  }

  return 0;
}
