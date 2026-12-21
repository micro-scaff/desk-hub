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

export default function useAppointments(editor: IEditor | undefined, close: (date: string) => void): IAppointments {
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
