# UI Registry

Every component is listed here when created. Each has a `.module.css` file and a Vitest test.

| Component | Path | Type | Props | Used in | Status |
|---|---|---|---|---|---|
| Navbar | components/Navbar | Server | none (links: Home, Projects, Blog, Contact) | layout | planned |
| Footer | components/Footer | Server | none | layout | planned |
| ProjectCard | components/ProjectCard | Server | project: Project | Home, Projects | planned |
| ArticleCard | components/ArticleCard | Server | article: ArticleSummary | Blog list | planned |
| SourceList | components/SourceList | Server | sources: Source[] | Article page | planned |
| Button / LinkButton | components/Button | Server | href, variant | Home, Contact | planned |

## Pages
| Route | File | Contains |
|---|---|---|
| / | app/page.tsx | intro, top 2 ProjectCards, Contact button |
| /projects | app/projects/page.tsx | ProjectCard grid |
| /projects/[slug] | app/projects/[slug]/page.tsx | problem, stack, work done, links |
| /blog | app/blog/page.tsx | ArticleCard list |
| /blog/[slug] | app/blog/[slug]/page.tsx | article, SourceList |
| /contact | app/contact/page.tsx | email, LinkedIn, GitHub |

Rule: before creating a component, check this registry for an existing one. Add a row on creation.
