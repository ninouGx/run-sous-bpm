export type AuthMode = "login" | "register";

/** The address that shows the homepage with the dialog open */
export const authHref = (mode: AuthMode) => `/?auth=${mode}`;

export function parseAuthMode(value: string | null): AuthMode | null {
  return value === "login" || value === "register" ? value : null;
}
