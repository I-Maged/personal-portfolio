import type { WriterInput } from "@/lib/writers/types";

export const writerInput: WriterInput = {
  topic: "A useful runtime update — Example Feed",
  source: {
    title: "A useful runtime update",
    url: "https://example.com/runtime",
    feedName: "Example Feed",
    publishedAt: "2026-12-24T10:00:00.000Z",
    text: "The runtime team released an update that loads only the modules an application needs during startup. The team reports faster startup for production services that use the new lazy module path.",
  },
};

export const modelDraft = {
  title: "A useful runtime update",
  summary: "What changed and why developers should care.",
  content: "The update reduces startup work. [1]",
  sources: [{ title: "Invented source", url: "https://invented.example/fake" }],
};
