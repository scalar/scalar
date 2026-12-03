/**
 * A plugin that only registers themes: a brand theme and a high-contrast one. The browser imports it through
 * `pluginUrls`, so it needs no build step.
 */
export default () => ({
  name: 'acme-themes',
  extensions: [],
  themes: [
    {
      slug: 'acme',
      name: 'Acme',
      description: 'Acme brand colors',
      theme: `
.light-mode {
  --scalar-color-accent: #0f766e;
  --scalar-background-1: #f7fbfa;
  --scalar-background-2: #ecf5f3;
  --scalar-background-accent: #0f766e1f;
}
.dark-mode {
  --scalar-color-accent: #5eead4;
  --scalar-background-1: #0b1f1d;
  --scalar-background-2: #12302c;
  --scalar-background-accent: #5eead41f;
}`,
    },
    {
      slug: 'acme-contrast',
      name: 'Acme (high contrast)',
      description: 'Acme with maximum contrast',
      theme: `
.light-mode {
  --scalar-color-1: #000000;
  --scalar-color-2: #1a1a1a;
  --scalar-color-accent: #005a9c;
  --scalar-background-1: #ffffff;
  --scalar-background-2: #f2f2f2;
  --scalar-border-color: #000000;
}
.dark-mode {
  --scalar-color-1: #ffffff;
  --scalar-color-2: #e6e6e6;
  --scalar-color-accent: #7cc4ff;
  --scalar-background-1: #000000;
  --scalar-background-2: #121212;
  --scalar-border-color: #ffffff;
}`,
    },
  ],
})
