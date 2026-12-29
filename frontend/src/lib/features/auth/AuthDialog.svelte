<script lang="ts">
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { X } from "@lucide/svelte";
  import { Dialog } from "bits-ui";
  import { Button } from "#lib/components/ui/button/index.ts";
  import { Input } from "#lib/components/ui/input/index.ts";
  import { Label } from "#lib/components/ui/label/index.ts";
  import { RequestError } from "#lib/shared/api/client.ts";
  import { authHref, parseAuthMode, type AuthMode } from "./auth-dialog.ts";
  import { authService } from "./auth.service.ts";

  const COPY = {
    login: {
      title: "Login",
      description: "Open your runs and their songs.",
      submit: "Login",
      pending: "Logging in...",
      question: "No account yet?",
      other: "register",
      otherLabel: "Create an account",
    },
    register: {
      title: "Create an account",
      description: "You connect Strava and Last.fm afterwards.",
      submit: "Create account",
      pending: "Creating account...",
      question: "Already have an account?",
      other: "login",
      otherLabel: "Login",
    },
  } as const;

  const mode = $derived(parseAuthMode(page.url.searchParams.get("auth")));

  // The text stays in place while the dialog fades out.
  let shownMode = $state<AuthMode>("login");
  $effect.pre(() => {
    if (mode) shownMode = mode;
  });
  const copy = $derived(COPY[shownMode]);

  let email = $state("");
  let password = $state("");
  let confirmation = $state("");
  let isPending = $state(false);
  let notice = $state("");
  let formError = $state("");
  let errors = $state<{
    email?: string;
    password?: string;
    confirmation?: string;
  }>({});

  function reset() {
    password = "";
    confirmation = "";
    notice = "";
    formError = "";
    errors = {};
  }

  function show(next: AuthMode | null) {
    reset();
    return goto(next ? authHref(next) : "/", {
      reset: false,
      replace: true,
    });
  }

  function explain(error: unknown) {
    const status = error instanceof RequestError ? error.status : 0;
    if (status === 401) return "Wrong email or password.";
    if (status === 429) return "Too many attempts. Try again in a minute.";
    return "The server did not answer as expected. Try again.";
  }

  function validate() {
    errors = {};
    if (!email) errors.email = "Enter your email.";
    if (password.length < 8) errors.password = "Use at least 8 characters.";
    if (shownMode === "register" && password !== confirmation) {
      errors.confirmation = "The two passwords are different.";
    }
    return Object.keys(errors).length === 0;
  }

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    notice = "";
    formError = "";
    if (isPending || !validate()) return;

    isPending = true;
    try {
      if (shownMode === "login") {
        await authService.login({ email, password });
        await goto("/dashboard");
      } else {
        await authService.register({ email, password });
        await show("login");
        notice = "Registration received. Log in to continue.";
      }
    } catch (error) {
      formError = explain(error);
    } finally {
      isPending = false;
    }
  }
</script>

{#snippet fieldError(
  id: "email" | "password" | "confirmation",
  message: string | undefined,
)}
  {#if message}
    <p id="{id}-error" class="text-destructive text-sm">{message}</p>
  {/if}
{/snippet}

<Dialog.Root
  bind:open={
    () => mode !== null,
    (open) => {
      if (!open) show(null);
    }
  }
>
  <Dialog.Portal>
    <Dialog.Overlay
      class="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-black/60 backdrop-blur-sm motion-reduce:animate-none"
    />
    <Dialog.Content
      class="bg-card text-card-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border p-6 shadow-lg duration-200 motion-reduce:animate-none"
    >
      <Dialog.Title class="pr-10 text-2xl font-bold">{copy.title}</Dialog.Title>
      <Dialog.Description class="text-muted-foreground mt-1 text-sm">
        {copy.description}
      </Dialog.Description>

      <form onsubmit={submit} novalidate class="mt-6 space-y-4">
        {#if notice}
          <p role="status" class="bg-secondary rounded-md p-3 text-sm">
            {notice}
          </p>
        {/if}

        <div class="space-y-2">
          <Label for="email">Email</Label>
          <Input
            id="email"
            type="email"
            autocomplete="email"
            bind:value={email}
            disabled={isPending}
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? "email-error" : undefined}
          />
          {@render fieldError("email", errors.email)}
        </div>

        <div class="space-y-2">
          <Label for="password">Password</Label>
          <Input
            id="password"
            type="password"
            autocomplete={shownMode === "login"
              ? "current-password"
              : "new-password"}
            bind:value={password}
            disabled={isPending}
            aria-invalid={!!errors.password}
            aria-describedby={errors.password ? "password-error" : undefined}
          />
          {@render fieldError("password", errors.password)}
        </div>

        {#if shownMode === "register"}
          <div class="space-y-2">
            <Label for="confirmation">Confirm password</Label>
            <Input
              id="confirmation"
              type="password"
              autocomplete="new-password"
              bind:value={confirmation}
              disabled={isPending}
              aria-invalid={!!errors.confirmation}
              aria-describedby={errors.confirmation
                ? "confirmation-error"
                : undefined}
            />
            {@render fieldError("confirmation", errors.confirmation)}
          </div>
        {/if}

        {#if formError}
          <p
            role="alert"
            class="text-destructive bg-destructive/10 rounded-md p-3 text-sm"
          >
            {formError}
          </p>
        {/if}

        <Button type="submit" class="w-full" disabled={isPending}>
          {isPending ? copy.pending : copy.submit}
        </Button>
      </form>

      <p class="text-muted-foreground mt-4 text-center text-sm">
        {copy.question}
        <button
          type="button"
          class="text-foreground cursor-pointer underline underline-offset-4"
          disabled={isPending}
          onclick={() => show(copy.other)}
        >
          {copy.otherLabel}
        </button>
      </p>

      <Dialog.Close
        class="text-muted-foreground hover:text-foreground focus-visible:ring-ring absolute top-3 right-3 flex size-10 cursor-pointer items-center justify-center rounded-md focus-visible:ring-2 focus-visible:outline-none"
      >
        <X class="size-4" />
        <span class="sr-only">Close</span>
      </Dialog.Close>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>
