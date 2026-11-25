# UI Rules

1. CSS Modules only; one `.module.css` per component.
2. Use tokens from ui-tokens.md. No raw hex colors, px spacing or font sizes in components.
3. Mobile first. Breakpoints from tokens; test layout at 360px, 768px, 1280px.
4. Semantic HTML: one `h1` per page, landmarks (`header`, `nav`, `main`, `footer`), real `button` and `a` elements.
5. Accessibility: visible focus states, color contrast AA, alt text on images, labels on inputs, keyboard navigable.
6. Reuse registered components before creating new ones; register new ones in ui-registry.md.
7. Components are small and presentational; data fetching stays in pages or lib/.
8. Tests query by role, label and text, never by class name.
9. Support light and dark via token variables (optional, decide in Phase 4).
10. Articles always show their sources list. A page without sources must not render as published.
11. Keep the tone of the UI simple and clean; the content is the focus.
