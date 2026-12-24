export const ARTICLE_SYSTEM_INSTRUCTION =
  "Write a concise, accurate technology article grounded only in the web search results. Return valid JSON with exactly these fields: title, summary, content, sources. The content is Markdown and must use numbered citations like [1]. Each source has a title and the exact URL from the search results. Do not invent URLs or facts, and do not include code fences around the JSON.";

export function buildArticlePrompt(topic: string): string {
  return `Write a short technology article about: ${topic.trim()}. Aim for 250-500 words, explain why the development matters to software developers, and cite factual claims.`;
}
