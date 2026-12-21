import Calendar from "@/modules/calendar";
import type {
  ICalendarTasks
} from "@/modules/calendar/types";
import useTasks from "@/modules/tasks/hooks/useTasks";

interface IPageProps {
  active: boolean;
  tasksEnabled: boolean;
}

/** 待办和日程各自持久化，两个页面只共享已保存的待办记录。 */
export default function CalendarPage({
  active, tasksEnabled
}: IPageProps): React.JSX.Element {
  const {
    items, busy, message, retry, save
  } = useTasks(tasksEnabled);

  const tasks: ICalendarTasks | undefined = tasksEnabled ? {
    items,
    busy,
    message,
    retry,
    toggle: item => {
      return save({
        ...item,
        done: !item.done
      });
    }
  } : undefined;

  return (
    <Calendar
      active={active}
      tasks={tasks} />
  );
}
