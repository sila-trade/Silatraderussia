# CargoX research corpus (downloaded 2026-09-30)
- site/            cargox.io pages + content-hub blog (248 pages) as markdown; header lines give URL/TITLE/DESC
- help/            cargox.help help-center (241 articles + 8 collections)
- devdocs/         developer.cargox.digital (Docusaurus API docs, 19 pages)
- api/             openapi_integrations.json (public OpenAPI 3.0.3, 52 ops, 133 schemas) + openapi_endpoints.txt
- bundles/         public client JS of platform apps (*.pretty = beautified)
    documents-app/ cargox.digital main app (Vue 2 SPA, v1.288.0) — env.js lists sibling apps
    create/        create.cargox.digital document creator (Next.js)
    docs/          docs.cargox.digital (Next.js, same page map as create)
    filings/       filings.cargox.digital (Next.js)
    settings/      settings.cargox.digital (Next.js)
- groups/          file lists used to split reading work
Site stack (observed): Nuxt 3 + DatoCMS + Algolia + HubSpot + Matomo + Wistia + Spline; help center on Intercom.
