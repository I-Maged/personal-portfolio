import { loadRecentCandidates, tryExtractChoices } from "@/lib/feeds/collect";
import type { RelevanceSelector } from "@/lib/feeds/relevance";
import type { FeedSource } from "@/lib/feeds/sources";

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

  log(
    `\nResult: selected ${extraction.selected.item.title} (${extraction.selected.item.url}), ${extraction.selected.text.length} chars`,
  );
  return 0;
}
