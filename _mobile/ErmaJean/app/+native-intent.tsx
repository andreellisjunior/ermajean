export function redirectSystemPath({ path }: { path: string }) {
  return /^\w[\w+.-]*:\/\/expo-sharing(?:[/?#]|$)/.test(path)
    ? "/generate-modal?mode=share&arrival=" + Date.now()
    : path;
}
