# UI Tokens

Defined as CSS variables in `styles/tokens.css`. Values are starting points; adjust once and keep everything else referencing them.

```css
:root {
  /* color */
  color-scheme: dark;
  --background: #212428;
  --surface: #1e2024;
  --surface-raised: #24272b;
  --foreground: #e4e6eb;
  --muted: #9da4ae;
  --accent: #ff3864;
  --accent-soft: rgba(255, 56, 100, 0.13);
  --border: rgba(255, 255, 255, 0.08);
  --shadow-card: 10px 10px 24px #191b1e, -10px -10px 24px #292d32;

  /* typography */
  --font-crimson: "Crimson Text", serif;
  --text-sm: 0.875rem;
  --text-base: 1rem;
  --text-lg: 1.25rem;
  --text-xl: 1.75rem;
  --text-2xl: 2.5rem;
  --leading-tight: 1.2;
  --leading-body: 1.6;

  /* spacing */
  --space-1: 0.25rem;
  --space-2: 0.5rem;
  --space-3: 0.75rem;
  --space-4: 1rem;
  --space-6: 1.5rem;
  --space-8: 2rem;
  --space-12: 3rem;

  /* shape */
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 16px;
  --shadow-sm: 0 1px 2px rgb(0 0 0 / 0.08);
  --shadow-md: 0 4px 12px rgb(0 0 0 / 0.1);

  /* layout */
  --container-max: 72rem;
  --bp-md: 768px;
  --bp-lg: 1024px;
}
```

Note: CSS variables can't be used inside `@media` queries; hardcode breakpoint values there and keep them in sync with the list above.
