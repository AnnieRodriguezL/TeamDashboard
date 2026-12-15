import { useState } from "react";
import type { CreatedTask, TaskRequest } from "../../../core/application/task-registrar";
import { errorMessage } from "../../../core/domain/errors";
import { publishImages } from "../../api/evidence";
import { useConfig } from "../../config";
import { showOutcome, type Outcome } from "../../lib/alerts";
import { longDate } from "../../lib/format";

async function publish(taskId: number, images: File[]): Promise<Outcome> {
  if (!images.length) return {};
  try {
    const { error } = await publishImages(taskId, images);
    if (error) throw new Error(error);
    return { done: [`${images.length} imagen(es) publicadas en la Discusión de #${taskId}.`] };
  } catch (error) {
    return { problems: [`No se pudieron publicar las imágenes: ${errorMessage(error)}`] };
  }
}

type Submission<Task> = {
  date: string;
  today?: string;
  create: (request: TaskRequest) => Promise<Task>;
  /** Líneas propias del tipo de tarea. */
  describe?: (task: Task) => string[];
  onCreated: () => void;
};

/** Formulario común de las tareas nuevas: título, horas, descripción e imágenes. */
export function useTaskForm() {
  const { defaultTaskTitle, locale } = useConfig();
  const [title, setTitle] = useState(defaultTaskTitle);
  const [hoursText, setHoursText] = useState("");
  const [description, setDescription] = useState("");
  const [images, setImages] = useState<File[]>([]);
  const [creating, setCreating] = useState(false);
  const hours = Math.max(Number(hoursText) || 0, 0);

  const reset = () => {
    setTitle(defaultTaskTitle);
    setHoursText("");
    setDescription("");
    setImages([]);
  };

  async function submit<Task extends CreatedTask>({ date, today, create, describe, onCreated }: Submission<Task>) {
    if (creating) return;
    setCreating(true);
    try {
      const task = await create({ title, hours, description, date });
      const evidence = await publish(task.id, images);
      reset();
      onCreated();
      const when = task.date === today ? "" : ` (registrada el ${longDate(task.date, locale)}, ${task.sprint})`;
      void showOutcome({
        done: [
          `Tarea #${task.id} creada y cerrada${when}: ${task.url}`,
          ...(describe?.(task) ?? []),
          ...(task.daily ? [`Anotada en ${task.daily.created ? "la nueva" : "la"} tarea diaria #${task.daily.id}: ${task.daily.url}`] : []),
          ...(evidence.done ?? []),
        ],
        problems: [
          ...(task.dailyError ? [`La tarea se creó, pero no se pudo actualizar la tarea diaria: ${task.dailyError}`] : []),
          ...(evidence.problems ?? []),
        ],
      });
    } catch (error) {
      void showOutcome({ problems: [errorMessage(error)] }); // se conservan los datos para reintentar
    } finally {
      setCreating(false);
    }
  }

  return {
    title, setTitle, hoursText, setHoursText, description, setDescription, images, setImages,
    hours, creating, complete: !!title.trim() && hours > 0 && !!description.trim(), submit,
  };
}

export type TaskForm = ReturnType<typeof useTaskForm>;
