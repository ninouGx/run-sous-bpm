# Run Sous BPM

See which song was playing on every stretch of your run. Run Sous BPM puts your Last.fm history on your Strava routes.

![Homepage with a demo run along the Seine, cut into eight songs](.github/assets/homepage.png)

Open an activity to get its route on a map, with one colour per song. Click a song to highlight its streets, or click the route to find the song.

![Dashboard with a run on the map and its songs in a timeline](.github/assets/dashboard.png)

Both images show made-up data.

## How it works

```mermaid
flowchart LR
    Strava -->|GPS point per second| API
    Lastfm[Last.fm] -->|song and start time| API
    API[Rust API] --> DB[(TimescaleDB)]
    API -->|one segment per song| Web[SvelteKit site]
    API --> Redis[(Redis sessions)]
```

1. You connect Strava and enter your Last.fm username.
2. A sync imports your activities and their GPS points.
3. When you open an activity, the API fetches the songs you played during it.
4. The API cuts the route at the start time of each song, and simplifies each segment for the map.

| Folder | Content |
|---|---|
| `backend/api` | HTTP routes, sessions, rate limits (Axum) |
| `backend/core` | Services, encryption, database access (SeaORM) |
| `backend/integrations` | Strava, Last.fm and Spotify clients |
| `backend/migration` | Database migrations |
| `frontend` | SvelteKit 3, Tailwind 4, MapLibre |

## Run it locally

You need Rust, Node.js 22, Docker, a [Strava API application](https://www.strava.com/settings/api) and a [Last.fm API key](https://www.last.fm/api/account/create). Last.fm answers read requests only when the owner of the key has a [Pro account](https://www.last.fm/api/tos).

```bash
cp .env.example .env
openssl rand -hex 32 > encryption.key && chmod 400 encryption.key
docker compose up -d
```

Set the authorization callback domain of your Strava application to `localhost`. Fill in the Strava and Last.fm values in `.env`, then start the backend:

```bash
cd backend
cargo run --package migration
cargo run --package run-sous-bpm-api
```

In a second terminal, start the site on <http://localhost:5173>:

```bash
cd frontend
npm ci
npm run dev
```

## Checks

```bash
cd backend && cargo fmt --check && cargo clippy --all-targets && cargo test
cd frontend && npm run lint && npm run check && npm run build
```

## Security

- Strava and Spotify tokens are encrypted with AES-256-GCM before they reach the database.
- OAuth uses PKCE, and the callback accepts only the browser that started the connection.
- Passwords are hashed with Argon2. Login and registration are rate limited.
- The site sends a content security policy that allows scripts from its own origin only.

## Status

New activities need a Last.fm key whose owner has a Pro account. Song tempo is not in the app yet. It is the next step, to compare it with running pace.
