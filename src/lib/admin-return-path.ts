// Only the dashboard and supported detail pages can resume after login.
export function adminReturnPath(value: string | null) {
  if (!value || !/^\/(user|contents|dashboard)(\?|$)/.test(value)) return "/dashboard";
  return value;
}
