export function redirectSystemPath({ path }: { path: string }) {
  // The active auth browser consumes this link. Keep credentials out of navigation.
  if (/^ermajean:\/\/oauth-callback(?:[/?#]|$)/i.test(path)) return "/sign-in";
  // SuperwallProvider receives the original link through Linking. Keep redemption
  // parameters out of Expo Router and let the server verify the signed-in plan.
  if (/^https:\/\/ermajean\.superwall\.app\/app-link(?:[/?#]|$)/i.test(path))
    return "/profile?section=subscription";
  return /^\w[\w+.-]*:\/\/expo-sharing(?:[/?#]|$)/.test(path)
    ? "/generate-modal?mode=share&arrival=" + Date.now()
    : path;
}
