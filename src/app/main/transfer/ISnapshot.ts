import type {
  IAppointment
} from "@/modules/calendar/types";
import type {
  INote
} from "@/modules/notes/types";
import type {
  IPetHome
} from "@/modules/pets/types";
import type {
  ITask
} from "@/modules/tasks/types";
import type {
  ISettings
} from "@/settings/schema";

interface ISnapshot {
  settings: ISettings;
  tasks: ITask[];
  calendar: IAppointment[];
  notes: INote[];
  pets: IPetHome | null;
}

export type { ISnapshot as default };
