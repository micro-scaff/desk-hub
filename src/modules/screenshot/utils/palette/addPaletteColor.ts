import readPreferences from "./readPreferences";
import savePreferences from "./savePreferences";

export default function addPaletteColor(hex: string): boolean {
  if (!(/^#[\da-f]{6}(?:[\da-f]{2})?$/i).test(hex)) {
    return false;
  }

  const color = hex.toLowerCase().padEnd(9, "f");

  const data = readPreferences();

  return (
    data.colors.includes(color) ||
    savePreferences({
      ...data,
      colors: [
        ...data.colors,
        color
      ]
    })
  );
}
