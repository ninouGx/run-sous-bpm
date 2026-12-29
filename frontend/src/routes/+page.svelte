<script lang="ts">
  import { Button } from "#lib/components/ui/button/index.ts";
  import AuthDialog from "#lib/features/auth/AuthDialog.svelte";
  import { authHref } from "#lib/features/auth/auth-dialog.ts";
  import { userStore } from "#lib/stores/user.ts";
  import RunDemo from "#lib/features/home/RunDemo.svelte";
  import {
    clockAt,
    coordinatesAt,
    songs,
  } from "#lib/features/home/demo-run.ts";

  const REPOSITORY = "https://github.com/ninouGx/run-sous-bpm";

  const rows = [2, 3, 4].flatMap((index) => {
    const { title, artist, start } = songs[index]!;
    return [
      { at: start, song: `${title}, ${artist}` },
      { at: start + 70, position: coordinatesAt(start + 70), under: title },
    ];
  });
</script>

<svelte:head>
  <title>Run Sous BPM: your run, song by song</title>
  <meta
    name="description"
    content="Put your Last.fm listening history on your Strava routes, and see which song played on each stretch of a run."
  />
</svelte:head>

<AuthDialog />

<header class="border-b">
  <div class="container mx-auto flex items-center justify-between px-4 py-4">
    <a href="/" class="text-xl font-bold">Run Sous BPM</a>
    <nav class="flex items-center gap-2">
      <Button href={REPOSITORY} variant="ghost" class="max-sm:hidden">
        Source code
      </Button>
      {#if $userStore.isAuthenticated}
        <Button href="/dashboard" variant="outline">Dashboard</Button>
      {:else}
        <Button
          href={authHref("login")}
          variant="outline"
          data-sveltekit-reset={false}
        >
          Login
        </Button>
      {/if}
    </nav>
  </div>
</header>

<div class="container mx-auto px-4">
  <div
    class="grid items-start gap-x-16 gap-y-6 pt-6 pb-8 sm:pt-10 lg:grid-cols-[1.35fr_1fr]"
  >
    <h1 class="text-4xl font-bold tracking-tight text-balance sm:text-5xl">
      See which song was playing on every stretch of your run
    </h1>
    <div>
      <p class="text-muted-foreground max-w-[56ch] text-lg leading-relaxed">
        Run Sous BPM puts your Last.fm history on your Strava routes. Pick a
        song to find the streets, or pick a street to find the song.
      </p>
      {#if !$userStore.isAuthenticated}
        <Button
          href={authHref("register")}
          size="lg"
          class="mt-5"
          data-sveltekit-reset={false}
        >
          Create an account
        </Button>
      {/if}
    </div>
  </div>

  <RunDemo />

  <section
    class="grid gap-x-16 gap-y-8 py-20 sm:py-28 lg:grid-cols-[1fr_1.35fr]"
  >
    <div>
      <h2 class="text-3xl font-bold tracking-tight">Matched by the clock</h2>
      <p class="text-muted-foreground mt-4 max-w-[52ch] leading-relaxed">
        Strava knows where you were each second. Last.fm knows when each song
        started. Run Sous BPM lines up the two, so each song gets its own
        stretch of the route.
      </p>
    </div>

    <div class="overflow-x-auto">
      <table class="w-full text-sm tabular-nums">
        <thead class="text-muted-foreground text-left">
          <tr class="border-b">
            <th class="py-3 pr-4 sm:pr-6 font-normal">Time</th>
            <th class="py-3 pr-4 sm:pr-6 font-normal">From Last.fm</th>
            <th class="py-3 font-normal">From Strava</th>
          </tr>
        </thead>
        <tbody>
          {#each rows as row (row.at)}
            <tr class="border-b">
              <td class="text-muted-foreground py-3 pr-4 sm:pr-6">
                {clockAt(row.at, true)}
              </td>
              <td class="py-3 pr-4 sm:pr-6">
                {#if row.song}
                  {row.song}
                {:else}
                  <span class="text-muted-foreground">
                    {row.under} still playing
                  </span>
                {/if}
              </td>
              <td class="py-3">{row.position ?? ""}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </section>

  <section class="border-t py-20 sm:py-28">
    <h2 class="text-3xl font-bold tracking-tight">What it needs from you</h2>
    <dl class="mt-8 grid gap-x-16 gap-y-8 leading-relaxed md:grid-cols-3">
      <div>
        <dt class="text-lg font-semibold">Your Strava account</dt>
        <dd class="text-muted-foreground mt-2">
          Read access to your activities, private ones included. The access
          token is encrypted before it is stored.
        </dd>
      </div>
      <div>
        <dt class="text-lg font-semibold">Your Last.fm username</dt>
        <dd class="text-muted-foreground mt-2">
          No Last.fm password. Your player has to scrobble while you run, or
          sync its plays afterwards.
        </dd>
      </div>
      <div>
        <dt class="text-lg font-semibold">A way out</dt>
        <dd class="text-muted-foreground mt-2">
          Disconnect Strava from the dashboard, and its token is deleted.
        </dd>
      </div>
    </dl>
  </section>

  <footer
    class="text-muted-foreground flex flex-wrap justify-between gap-4 border-t py-8 text-sm"
  >
    <p>The run on this page is a drawing, not a real activity.</p>
    <a href={REPOSITORY} class="hover:text-foreground underline">
      Source code on GitHub
    </a>
  </footer>
</div>
