import Calendar from "@/modules/calendar";
import type {
  ICalendarTasks
} from "@/modules/calendar/types";
import useTasks from "@/modules/tasks/hooks/useTasks";

interface IPageProps {
  active: boolean;
  tasksEnabled: boolean;
}

/**
 * 在日历中按需展示已保存的待办记录。
 * @param props 日历与待办的联动选项。
 * @param props.active 日历页面是否位于前台。
 * @param props.tasksEnabled 待办工具是否启用。
 * @returns 日历工具页面。
 */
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
