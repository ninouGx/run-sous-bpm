import { redirect } from "@sveltejs/kit";
import { authService } from "#lib/features/auth/auth.service.ts";
import { authHref } from "#lib/features/auth/auth-dialog.ts";
import type { LayoutLoad } from "./$types";

export const ssr = false; // Force CSR pour le dashboard

export const load: LayoutLoad = async () => {
  // Vérifier l'authentification
  const user = await authService.checkAuth();

  if (!user) {
    // Pas authentifié → Redirect vers login
    throw redirect(303, authHref("login"));
  }

  return {
    user,
  };
};
