/**
 * 手动选键和主进程校验使用同一份 Electron 主键列表。
 */
const shortcutKeys = {
  功能键: Array.from({
    length: 24
  }, (_value, i) => {
    return `F${i + 1}`;
  }),
  编辑与导航: [
    "PrintScreen",
    "Space",
    "Tab",
    "Enter",
    "Escape",
    "Backspace",
    "Delete",
    "Insert",
    "Up",
    "Down",
    "Left",
    "Right",
    "Home",
    "End",
    "PageUp",
    "PageDown",
    "Capslock",
    "Numlock",
    "Scrolllock"
  ],
  字母: [
    ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"
  ],
  数字: [
    ..."0123456789"
  ],
  标点: [
    ..."`-=[]\\;',./"
  ],
  数字小键盘: [
    ...Array.from({
      length: 10
    }, (_value, i) => {
      return `num${i}`;
    }),
    "numadd",
    "numsub",
    "nummult",
    "numdiv",
    "numdec"
  ],
  媒体: [
    "VolumeUp",
    "VolumeDown",
    "VolumeMute",
    "MediaNextTrack",
    "MediaPreviousTrack",
    "MediaStop",
    "MediaPlayPause"
  ]
};

export default shortcutKeys;
