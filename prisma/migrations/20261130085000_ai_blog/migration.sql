CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA extensions;

CREATE TABLE public.articles (
    id UUID NOT NULL,
    slug VARCHAR(140) NOT NULL,
    title VARCHAR(180) NOT NULL,
    summary VARCHAR(500) NOT NULL,
    content TEXT NOT NULL,
    status VARCHAR(16) NOT NULL DEFAULT 'draft',
    created_at TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ(6) NOT NULL,
    published_at TIMESTAMPTZ(6),
    CONSTRAINT articles_pkey PRIMARY KEY (id),
    CONSTRAINT articles_status_check CHECK (status IN ('draft', 'published', 'archived'))
);

CREATE TABLE public.article_sources (
    id UUID NOT NULL,
    article_id UUID NOT NULL,
    position INTEGER NOT NULL,
    title VARCHAR(300) NOT NULL,
    url TEXT NOT NULL,
    created_at TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT article_sources_pkey PRIMARY KEY (id),
    CONSTRAINT article_sources_article_id_fkey
        FOREIGN KEY (article_id) REFERENCES public.articles(id)
        ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE public.article_embeddings (
    article_id UUID NOT NULL,
    embedding extensions.vector,
    embedding_model VARCHAR(160) NOT NULL,
    dimensions INTEGER NOT NULL,
    created_at TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT article_embeddings_pkey PRIMARY KEY (article_id),
    CONSTRAINT article_embeddings_article_id_fkey
        FOREIGN KEY (article_id) REFERENCES public.articles(id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT article_embeddings_dimensions_check CHECK (dimensions > 0)
);

CREATE TABLE public.generation_runs (
    id UUID NOT NULL,
    run_date DATE NOT NULL,
    status VARCHAR(16) NOT NULL DEFAULT 'running',
    attempts INTEGER NOT NULL DEFAULT 1,
    started_at TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    finished_at TIMESTAMPTZ(6),
    error TEXT,
    article_id UUID,
    CONSTRAINT generation_runs_pkey PRIMARY KEY (id),
    CONSTRAINT generation_runs_run_date_key UNIQUE (run_date),
    CONSTRAINT generation_runs_status_check CHECK (status IN ('running', 'completed', 'failed')),
    CONSTRAINT generation_runs_article_id_fkey
        FOREIGN KEY (article_id) REFERENCES public.articles(id)
        ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE UNIQUE INDEX articles_slug_key ON public.articles(slug);
CREATE INDEX articles_status_published_at_idx ON public.articles(status, published_at);
CREATE UNIQUE INDEX article_sources_article_id_url_key
    ON public.article_sources(article_id, url);
CREATE UNIQUE INDEX article_sources_article_id_position_key
    ON public.article_sources(article_id, position);
CREATE INDEX article_sources_article_id_idx ON public.article_sources(article_id);
CREATE INDEX article_embeddings_embedding_model_idx
    ON public.article_embeddings(embedding_model);
CREATE INDEX generation_runs_article_id_idx ON public.generation_runs(article_id);
CREATE INDEX generation_runs_status_started_at_idx
    ON public.generation_runs(status, started_at);

ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.article_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.article_embeddings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.generation_runs ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.articles, public.article_sources TO anon, authenticated;

CREATE POLICY public_read_published_articles
    ON public.articles
    FOR SELECT
    TO anon, authenticated
    USING (status = 'published');

CREATE POLICY public_read_published_article_sources
    ON public.article_sources
    FOR SELECT
    TO anon, authenticated
    USING (
        EXISTS (
            SELECT 1
            FROM public.articles
            WHERE articles.id = article_sources.article_id
              AND articles.status = 'published'
        )
    );
