export const presets = [
  {
    name: "鸢尾紫",
    color: "#8050C7"
  },
  {
    name: "松石青",
    color: "#087E78"
  },
  {
    name: "靛蓝",
    color: "#4059D6"
  },
  {
    name: "陶土橙",
    color: "#C35026"
  },
  {
    name: "鲜绿",
    color: "#07C160"
  }
];

export const defaultAppearance = {
  mode: "system" as "system" | "light" | "dark",
  primaryColor: presets[0].color
};

export const isHex = (color: string): boolean => {
  return (/^#[A-F0-9]{6}$/i).test(color);
};
