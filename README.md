# Showm8 web

The web app uses Vite, React, TypeScript and TanStack Query. Use Node 24 and pnpm 11.

```sh
pnpm install
pnpm typecheck
pnpm build
```

## API and SSR

Start the integrated stack with `docker compose -f ../showm8-api/compose.yml up -d --build --wait`. The SSR server fetches initial route data from the API. Interactive requests use the same origin through Nginx. `pnpm dev` without `SHOWM8_API_ORIGIN` starts standalone fixture mode.

Set `SHOWM8_INDEXING=1` on a production SSR server to let search engines index public routes.

## Language

Interface strings belong in `src/lib/i18n/tr.json` and `src/lib/i18n/en.json`. Both dictionaries share the same namespaces and keys. Use locale-aware formatting for dates and numbers.

The signed-in account preference takes priority. Guests use their language cookie, then the trusted proxy country header. Turkey defaults to Turkish. Other and unknown locations default to English. Set `SHOWM8_COUNTRY_HEADER` to the name of the trusted provider header and have the edge overwrite incoming values. Local Docker emulates Türkiye.

The comment language defaults to the account language. Members can browse either language or both under the same title. Each comment retains the author's language at publication.
