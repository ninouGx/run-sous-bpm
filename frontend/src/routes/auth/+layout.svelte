<script lang="ts">
  import { userStore } from "#lib/stores/user.ts";
  import { goto } from "$app/navigation";
  import { onMount, type Snippet } from "svelte";

  let { children }: { children: Snippet } = $props();

  // Si déjà connecté, redirect vers dashboard
  onMount(() => {
    if ($userStore.isAuthenticated) {
      goto("/dashboard");
    }
  });
</script>

<div class="min-h-screen flex items-center justify-center bg-background">
  <div class="w-full max-w-md p-4 sm:p-8">
    <a href="/" class="mb-6 block text-center text-xl font-bold">
      Run Sous BPM
    </a>
    {@render children()}
  </div>
</div>
