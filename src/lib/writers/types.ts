export type SourceMaterial = {
  title: string;
  url: string;
  feedName: string;
  publishedAt: string;
  text: string;
};

export type WriterInput = {
  topic: string;
  source: SourceMaterial;
};
