import type { TaskRepository } from "@/core/repositories/taskrepository";
import type { Task } from "@/core/entities/task";

export class GetTasksForToday {
  private taskRepository: TaskRepository;

  constructor(taskRepository: TaskRepository) {
    this.taskRepository = taskRepository;
  }

  async execute(userId: string): Promise<Task[]> {
    return this.taskRepository.getTasksForToday(userId);
  }
}
