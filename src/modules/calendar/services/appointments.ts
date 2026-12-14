import {
  maxDate,
  minDate
} from "../utils/month";

interface IAppointment {
  id: string;
  date: string;
  title: string;
  time: string;
}

function isCalendarDate(value: unknown): boolean {
  if (typeof value !== "string" || value < minDate || value > maxDate || !(/^\d{4}-\d{2}-\d{2}$/).test(value)) {
    return false;
  }

  // Compare in UTC so invalid dates that roll into the next month cannot pass.
  const date = new Date(value);

  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isAppointment(value: unknown): value is IAppointment {
  if (!value || typeof value !== "object") {
    return false;
  }

  const {
    id, date, title, time
  } = value as Partial<IAppointment>;

  return typeof id === "string" && id.trim().length > 0 &&
    typeof title === "string" && isCalendarDate(date) &&
    typeof time === "string" && (!time || (/^(?:[01]\d|2[0-3]):[0-5]\d$/).test(time));
}

export async function readAppointments(): Promise<IAppointment[]> {
  const saved = await window.deskHub.readData("calendar");

  if (saved == null) {
    return [];
  }

  if (!Array.isArray(saved) || !saved.every(isAppointment)) {
    throw new Error("日程数据格式有误");
  }

  const ids = new Set(saved.map(item => {
    return item.id;
  }));

  if (ids.size !== saved.length) {
    throw new Error("日程编号重复，请检查本地数据。");
  }

  return saved;
}

export interface IEditor {
  action: "create" | "edit" | "delete";
  item: IAppointment;
}

export function newAppointment(date: string): IEditor {
  return {
    action: "create",
    item: {
      id: crypto.randomUUID(),
      date,
      title: "",
      time: ""
    }
  };
}

export async function saveAppointment(appointments: IAppointment[], editor: IEditor): Promise<IAppointment[]> {
  const {
    action, item
  } = editor;

  const next = appointments.filter(entry => {
    return entry.id !== item.id;
  });

  const expectedMatches = action === "create" ? 0 : 1;

  if (!isAppointment(item) || appointments.length - next.length !== expectedMatches) {
    throw new Error("日程内容或编号有误，请重新加载。");
  }

  if (action !== "delete") {
    next.push(item);
  }

  await window.deskHub.writeData("calendar", next);

  return next;
}

export type { IAppointment };
