// Slack detail links can resume only on these dashboard pages after login.
export function adminReturnPath(value: string | null) {
  if (!value || !/^\/(user|contents)(\?|$)/.test(value)) return "/dashboard";
  return value;
}
