import {
  useEffect,
  useState
} from "react";

import {
  readAppointments,
  saveAppointment
} from "../services";
import type {
  IAppointment,
  IEditor
} from "../types";

interface IAppointments {
  appointments?: IAppointment[];
  retry?: () => void;
  saving: boolean;
  save: (item: IAppointment) => Promise<void>;
}

/**
 * 加载日程，写入编辑结果，并在收到查看请求时定位目标日期与日程。
 * @param editor 已有编辑内容，存在草稿时推迟打开其他日程。
 * @param close 记录返回日期并关闭当前编辑器。
 * @param open 打开用户选择的日程。
 * @returns 加载状态与保存、重试入口。
 */
export default function useAppointments(editor: IEditor | undefined, close: (date: string) => void, open: (value: IEditor) => void): IAppointments {
  const [
    appointments,
    setAppointments
  ] = useState<IAppointment[]>();

  const [
    loadError,
    setLoadError
  ] = useState(false);

  const [
    saving,
    setSaving
  ] = useState(false);

  function load(): void {
    readAppointments().then(setAppointments).catch(() => {
      return setLoadError(true);
    });
  }

  useEffect(load, []);
  useEffect(() => {
    if (!appointments || editor) {
      return;
    }

    return window.deskHub.onAgendaOpen("calendar", id => {
      const item = appointments.find(entry => {
        return entry.id === id;
      });

      if (!item) {
        return;
      }

      close(item.date);
      open({
        action: "edit",
        item,
        preview: Boolean(item.subtitle?.trim())
      });
    });
  }, [
    appointments,
    editor,
    open,
    close
  ]);

  async function save(item: IAppointment): Promise<void> {
    if (!editor || !appointments) {
      return;
    }

    setSaving(true);

    try {
      const next = await saveAppointment(appointments, {
        action: editor.action,
        item
      });

      setAppointments(next);
      close(item.date);
    } finally {
      setSaving(false);
    }
  }

  return {
    appointments,
    saving,
    save,
    retry: loadError ? () => {
      setLoadError(false);
      load();
    } : undefined
  };
}
