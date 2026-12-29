import { error, redirect } from "@sveltejs/kit";
import { authHref, parseAuthMode } from "#lib/features/auth/auth-dialog.ts";
import type { RequestHandler } from "./$types";

// Login and registration are a dialog on the homepage. These addresses may be bookmarked.
export const GET: RequestHandler = ({ params }) => {
  const mode = parseAuthMode(params.mode);
  if (!mode) error(404, "Not found");
  redirect(307, authHref(mode));
};
