export interface Task {
  title: string;
  done: boolean;
}

export function formatTask(task: Task): string {
  const mark = task.done ? "[x]" : "[ ]";
  return `${mark} ${task.title}`;
}
