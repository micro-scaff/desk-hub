export default function hexAlpha(value = 1): string {
  return Math.round(Math.min(1, Math.max(0, value)) * 255).
      toString(16).
      padStart(2, "0");
}
