/** Google sends everyone back to one address, so the page they came from waits in this tab. */
const KEY = "snapcos.after-google";

export function rememberForGoogle(next: string | null) {
  try {
    if (next) sessionStorage.setItem(KEY, next);
    else sessionStorage.removeItem(KEY);
  } catch {
    // Private windows can refuse storage. They land on the usual page instead.
  }
}

export function rememberedForGoogle() {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}
