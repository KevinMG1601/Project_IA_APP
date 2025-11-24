import type { Task, TaskFilters } from "@/core/entities/task";

export interface TaskRepository {
  create(task: Omit<Task, "id" | "createdAt" | "updatedAt">): Promise<Task>;
  getById(id: string): Promise<Task | null>;
  getByUser(userId: string, filters?: TaskFilters): Promise<Task[]>;
  update(id: string, updates: Partial<Task>): Promise<Task>;
  delete(id: string): Promise<void>;
  getTasksForToday(userId: string): Promise<Task[]>;
  getTasksByStatus(userId: string, status: Task["estado"]): Promise<Task[]>;
}
