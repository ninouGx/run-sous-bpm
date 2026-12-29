<script lang="ts">
  import { onMount } from "svelte";
  import { prefersReducedMotion, Tween } from "svelte/motion";
  import { cubicInOut } from "svelte/easing";
  import { getTrackColor } from "#lib/features/activity/utils/track-colors.ts";
  import {
    bridges,
    clockAt,
    duration,
    kmAt,
    positionAt,
    river,
    songIndexAt,
    songs,
    stretch,
    totalKm,
    VIEW,
  } from "./demo-run.ts";

  const OPENING_SONG = 3;
  const opening = (songs[OPENING_SONG]!.start + songs[OPENING_SONG]!.end) / 2;

  // The server renders the final state, so the page reads the same without JavaScript.
  const elapsed = new Tween(opening, { easing: cubicInOut });

  const stretches = songs.map((song) => stretch(song.start, song.end));
  const starts = songs.map((song) => positionAt(song.start));

  let active = $derived(songIndexAt(elapsed.current));
  let song = $derived(songs[active]!);
  let runner = $derived(positionAt(elapsed.current));

  onMount(() => {
    if (prefersReducedMotion.current) return;
    elapsed.set(0, { duration: 0 });
    elapsed.set(opening, { duration: 1600 });
  });

  function moveTo(seconds: number, glide = true) {
    elapsed.set(seconds, {
      duration: glide && !prefersReducedMotion.current ? 350 : 0,
    });
  }

  function goToSong(index: number) {
    const { start, end } = songs[index]!;
    moveTo((start + end) / 2);
  }
</script>

<section
  class="demo"
  aria-label="Demo run"
  style:--track={getTrackColor(active)}
>
  <div class="map">
    <svg
      viewBox="0 0 {VIEW.width} {VIEW.height}"
      role="img"
      aria-label="A {totalKm.toFixed(
        1,
      )} km loop along the Seine, cut into {songs.length} songs"
    >
      {#each river as arm, i (i)}
        <path d={arm} class="river" />
      {/each}

      {#each bridges as bridge (bridge.name)}
        <text
          x={bridge.x + (bridge.side === "above" ? 14 : -14)}
          y={bridge.y + (bridge.side === "above" ? -12 : 26)}
          text-anchor={bridge.side === "above" ? "start" : "end"}
          class="bridge"
        >
          {bridge.name}
        </text>
      {/each}

      {#each stretches as path, i (i)}
        <path
          d={path}
          class={["thread", i === active && "active"]}
          stroke={getTrackColor(i)}
        />
      {/each}

      {#each starts as start, i (i)}
        <circle
          cx={start.x}
          cy={start.y}
          r="5"
          class="bead"
          stroke={getTrackColor(i)}
        />
      {/each}

      <!-- Wide invisible strokes, so a pointer can pick a song on the route. -->
      {#each stretches as path, i (i)}
        <path
          d={path}
          class="target"
          role="presentation"
          onpointerenter={() => goToSong(i)}
        />
      {/each}

      <g transform="translate({runner.x} {runner.y})" class="runner">
        <circle r="15" class="rim" />
        <circle r="10" class="core" />
      </g>
    </svg>

    <div class="playing">
      <p class="title">{song.title}</p>
      <p class="artist">{song.artist}</p>
      <dl>
        <div>
          <dt>Time</dt>
          <dd>{clockAt(elapsed.current)}</dd>
        </div>
        <div>
          <dt>Distance</dt>
          <dd>{kmAt(elapsed.current)} km</dd>
        </div>
      </dl>
    </div>
  </div>

  <label class="scrub">
    <span class="sr-only">Position in the run</span>
    <input
      type="range"
      min="0"
      max={duration}
      step="1"
      value={elapsed.current}
      aria-valuetext="{clockAt(elapsed.current)}, {song.title} by {song.artist}"
      oninput={(event) => moveTo(event.currentTarget.valueAsNumber, false)}
    />
  </label>

  <ol class="songs">
    {#each songs as { title, artist, start, end }, i (title)}
      <li style:flex-grow={end - start}>
        <button
          type="button"
          aria-pressed={i === active}
          style:--track={getTrackColor(i)}
          onclick={() => goToSong(i)}
        >
          <span class="start">{clockAt(start)}</span>
          <span class="name"><i class="swatch"></i>{title}</span>
          <span class="by">{artist}</span>
        </button>
      </li>
    {/each}
  </ol>
</section>

<style>
  .demo {
    overflow: hidden;
    border: 1px solid var(--border);
    border-radius: var(--radius-xl);
    background: var(--card);
    font-variant-numeric: tabular-nums;
  }

  .map {
    position: relative;
    background: color-mix(in oklab, var(--background) 60%, var(--card));
  }

  svg {
    display: block;
    width: 100%;
    height: auto;
  }

  path {
    fill: none;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .river {
    stroke: var(--muted);
    stroke-width: 30;
  }

  .bridge {
    fill: var(--muted-foreground);
    font-size: 14px;
  }

  .thread {
    stroke-width: 4;
    opacity: 0.6;
    transition: opacity 150ms ease-out;
  }

  .thread.active {
    stroke-width: 9;
    opacity: 1;
  }

  .bead {
    fill: var(--card);
    stroke-width: 3;
  }

  .target {
    stroke: transparent;
    stroke-width: 34;
    pointer-events: stroke;
  }

  .runner {
    pointer-events: none;
  }

  .rim {
    fill: var(--track);
  }

  .core {
    fill: var(--foreground);
  }

  .playing {
    position: absolute;
    left: 24px;
    bottom: 24px;
    pointer-events: none;
  }

  .title {
    font-size: 28px;
    line-height: 1.2;
    font-weight: 700;
  }

  .artist,
  dt {
    color: var(--muted-foreground);
  }

  dl {
    display: flex;
    gap: 24px;
    margin-top: 16px;
    font-size: 14px;
  }

  .scrub {
    display: block;
    padding: 12px 0 8px;
    border-top: 1px solid var(--border);
  }

  input {
    display: block;
    width: 100%;
    height: 24px;
    margin: 0;
    appearance: none;
    background: transparent;
    cursor: grab;
  }

  input:active {
    cursor: grabbing;
  }

  input::-webkit-slider-runnable-track {
    height: 2px;
    background: var(--input);
  }

  input::-moz-range-track {
    height: 2px;
    background: var(--input);
  }

  input::-webkit-slider-thumb {
    appearance: none;
    width: 18px;
    height: 18px;
    margin-top: -8px;
    border: 0;
    border-radius: 50%;
    background: var(--foreground);
  }

  input::-moz-range-thumb {
    width: 18px;
    height: 18px;
    border: 0;
    border-radius: 50%;
    background: var(--foreground);
  }

  input:focus-visible {
    outline: 2px solid var(--ring);
    outline-offset: -2px;
  }

  .songs {
    display: flex;
    border-top: 1px solid var(--border);
  }

  .songs li {
    flex-basis: 0;
    min-width: 0;
  }

  .songs li + li {
    border-left: 1px solid var(--border);
  }

  button {
    display: grid;
    width: 100%;
    gap: 2px;
    padding: 10px 12px 14px;
    text-align: left;
    font-size: 14px;
    cursor: pointer;
  }

  button:hover {
    background: var(--accent);
  }

  button:focus-visible {
    outline: 2px solid var(--ring);
    outline-offset: -2px;
  }

  button[aria-pressed="true"] {
    background: var(--accent);
  }

  .start,
  .by {
    color: var(--muted-foreground);
    font-size: 12px;
  }

  .name,
  .by {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .name {
    font-weight: 500;
  }

  .swatch {
    display: inline-block;
    width: 8px;
    height: 8px;
    margin-right: 8px;
    border-radius: 50%;
    background: var(--track);
  }

  @media (max-width: 760px) {
    .map {
      overflow: hidden;
    }

    /* Crops the empty left side of the drawing, so the route fills the screen. */
    svg {
      width: 134%;
      margin-left: -21%;
    }

    .playing {
      position: static;
      padding: 4px 16px 16px;
    }

    .title {
      font-size: 20px;
    }

    .bridge {
      display: none;
    }

    .thread {
      stroke-width: 8;
    }

    .thread.active {
      stroke-width: 14;
    }

    .bead {
      r: 8px;
    }

    .rim {
      r: 25px;
    }

    .core {
      r: 16px;
    }

    .songs {
      flex-direction: column;
    }

    .songs li + li {
      border-left: 0;
      border-top: 1px solid var(--border);
    }

    button {
      grid-template-columns: 56px 1fr auto;
      align-items: baseline;
      padding: 10px 12px;
    }
  }
</style>
