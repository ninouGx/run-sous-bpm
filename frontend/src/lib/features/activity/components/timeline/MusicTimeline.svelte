<script lang="ts">
  import type {
    TrackWithTimestamp,
    MusicSegment,
  } from "#lib/shared/api/types.ts";
  import type { MapInteractionState } from "../../state/mapInteractionState.svelte";
  import type { Attachment } from "svelte/attachments";
  import { Music } from "@lucide/svelte";
  import TimelineItem from "./TimelineItem.svelte";
  import { getTrackColor } from "../../utils/track-colors";

  interface Props {
    tracks: TrackWithTimestamp[];
    segments: MusicSegment[];
    isAvailable: boolean;
    isLoading: boolean;
    interactionState: MapInteractionState;
    bindTimelineItemRef?: (segmentId: string) => Attachment<HTMLElement>;
  }

  let {
    tracks,
    segments,
    isAvailable,
    isLoading,
    interactionState,
    bindTimelineItemRef,
  }: Props = $props();
</script>

<div class="space-y-3">
  <div class="flex items-center gap-2 mb-4">
    <Music class="text-muted-foreground size-4" />
    <h4 class="font-semibold text-sm">Music timeline</h4>
  </div>

  <div
    class="space-y-2 max-h-96 md:max-h-[calc(max(55vh,300px)-36px)] overflow-y-auto pr-2"
    role="list"
  >
    {#if isLoading}
      <p class="text-sm text-muted-foreground">Loading music...</p>
    {:else if !isAvailable}
      <p class="text-sm text-muted-foreground">
        Last.fm did not return your songs. Open this activity again later.
      </p>
    {:else if tracks.length === 0}
      <p class="text-sm text-muted-foreground">
        No songs found for this activity.
      </p>
    {:else}
      {#each tracks as track (track.played_at)}
        {const segmentIndex = $derived(
          segments.findIndex((seg) => seg.track?.id === track.track_id),
        )}
        {const isHovered = $derived(
          interactionState.hoveredSegmentId === segmentIndex.toString(),
        )}
        {const isSelected = $derived(
          interactionState.selectedSegmentId === segmentIndex.toString(),
        )}
        {const segmentId = $derived(segmentIndex.toString())}
        {const color = $derived(getTrackColor(segmentIndex))}

        <TimelineItem
          {track}
          {segmentId}
          {color}
          {isHovered}
          {isSelected}
          onSelect={(id: string) => interactionState.selectSegment(id)}
          onHover={(id: string | null) => interactionState.hoverSegment(id)}
          bindRef={bindTimelineItemRef?.(segmentId)}
        />
      {/each}
    {/if}
  </div>
</div>
