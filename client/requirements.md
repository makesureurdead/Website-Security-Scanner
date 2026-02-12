## Packages
(none needed)

## Notes
UI uses existing shadcn/ui components already present in client/src/components/ui
PDF download uses `fetch` to retrieve blob from GET /api/scans/:id/report.pdf and triggers a browser download
All API calls include credentials: "include"
Tailwind font families rely on existing tailwind.config.ts (sans/serif/mono). Fonts are set via CSS variables in index.css (no tailwind config changes required)
