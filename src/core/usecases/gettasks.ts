import type { TaskRepository } from "@/core/repositories/taskrepository";
import type { Task, TaskFilters } from "@/core/entities/task";

export class GetTasks {
  private taskRepository: TaskRepository;

  constructor(taskRepository: TaskRepository) {
    this.taskRepository = taskRepository;
  }

  async execute(userId: string, filters?: TaskFilters): Promise<Task[]> {
    return this.taskRepository.getByUser(userId, filters);
  }
}
