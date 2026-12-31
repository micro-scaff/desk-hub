import message from "../message";

interface IChoice {
  value: string;
  label: string;
  disabled?: boolean;
}

/**
 * 将设备清单转换为全局选择器选项，合并默认项并避免显示原始设备编号。
 * @param devices 系统返回的可用设备。
 * @param kind 麦克风、扬声器或摄像头。
 * @param value 已选择的设备编号。
 * @param label 无设备名称时使用的分类名称。
 * @returns 默认设备、去重后的物理设备和已断开的选中设备。
 */
export default function deviceOptions(devices: readonly MediaDeviceInfo[], kind: MediaDeviceKind, value: string, label: string): IChoice[] {
  const choices = new Map<string, IChoice>();

  const defaultId = value === "default" ? "default" : "";

  choices.set(defaultId, {
    value: defaultId,
    label: message("device")
  });

  for (const device of devices) {
    const id = device.deviceId;

    if (device.kind !== kind || !id || id === "default" || choices.has(id)) {
      continue;
    }

    choices.set(id, {
      value: id,
      label: device.label || `${label} ${choices.size}`
    });
  }

  if (!choices.has(value)) {
    choices.set(value, {
      value,
      label: message("deviceUnavailable"),
      disabled: true
    });
  }

  return [
    ...choices.values()
  ];
}
