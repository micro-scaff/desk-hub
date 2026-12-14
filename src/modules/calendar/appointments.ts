interface IAppointment {
  id: string;
  date: string;
  title: string;
  time: string;
}

function isAppointment(value: unknown): value is IAppointment {
  if (!value || typeof value !== "object") {
    return false;
  }

  const {
    id, date, title, time
  } = value as Partial<IAppointment>;

  return typeof id === "string" && id.length > 0 &&
    typeof title === "string" && typeof time === "string" &&
    typeof date === "string" && (/^\d{4}-\d{2}-\d{2}$/).test(date);
}

export async function readAppointments(): Promise<IAppointment[]> {
  const saved = await window.deskHub.readData("calendar");

  if (saved == null) {
    return [];
  }

  if (!Array.isArray(saved) || !saved.every(isAppointment)) {
    throw new Error("日程数据格式有误");
  }

  return saved;
}

export type { IAppointment };
