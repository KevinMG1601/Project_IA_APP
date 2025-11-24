import { type TaskRepository, type Task, type TaskFilters, db } from "../../../index";
import { 
  collection, 
  doc, 
  addDoc, 
  getDoc, 
  getDocs, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy,
  Timestamp 
} from "firebase/firestore";

export class FirebaseTaskRepository implements TaskRepository {
  private sedeId: string;

  constructor(sedeId: string = "norte") {
    this.sedeId = sedeId;
  }

  private get tasksCollection() {
    return collection(db, "sedes", this.sedeId, "tareas_asignadas");
  }

  async create(taskData: Omit<Task, "id" | "createdAt" | "updatedAt">): Promise<Task> {
    const now = Date.now();
    const task = {
      ...taskData,
      createdAt: now,
      updatedAt: now,
    };

    // Usar la nueva estructura de datos
    const firestoreData = {
      titulo: task.titulo,
      descripcion: task.descripcion,
      estado: task.estado,
      prioridad: task.prioridad,
      assignedTo: task.assignedTo,
      assignedBy: task.assignedBy,
      tareaBaseId: task.tareaBaseId,
      createdAt: Timestamp.fromDate(new Date(task.createdAt)),
      updatedAt: Timestamp.fromDate(new Date(task.updatedAt)),
      fecha: task.fecha, // String en formato "dd/mm/yyyy"
      hora: task.hora,   // String en formato "HH:mm"
      completedAt: task.completedAt ? Timestamp.fromDate(new Date(task.completedAt)) : null,
      sedeId: task.sedeId,
      zonaId: task.zonaId,
      evidenciaUrl: task.evidenciaUrl || null,
      observaciones: task.observaciones || null,
    };

    const docRef = await addDoc(this.tasksCollection, firestoreData);

    return {
      ...task,
      id: docRef.id,
    };
  }

  async getById(id: string): Promise<Task | null> {
    const docRef = doc(this.tasksCollection, id);
    const docSnap = await getDoc(docRef);

    if (!docSnap.exists()) {
      return null;
    }

    return this.mapFirestoreToTask(docSnap.id, docSnap.data());
  }

  async getByUser(userId: string, filters?: TaskFilters): Promise<Task[]> {
    let q = query(
      this.tasksCollection,
      where("assignedTo", "==", userId),
      orderBy("createdAt", "desc")
    );

    if (filters?.estado && filters.estado.length > 0) {
      // Mapear estados nuevos a antiguos
      const oldStatuses = filters.estado.map(status => 
        status === "completa" ? "completed" :
        status === "en_progreso" ? "in_progress" :
        status === "cancelada" ? "cancelled" : "pending"
      );
      q = query(q, where("status", "in", oldStatuses));
    }

    if (filters?.prioridad && filters.prioridad.length > 0) {
      // Mapear prioridades nuevas a antiguas
      const oldPriorities = filters.prioridad.map(priority =>
        priority === "alta" ? "high" :
        priority === "urgente" ? "urgent" :
        priority === "baja" ? "low" : "medium"
      );
      q = query(q, where("priority", "in", oldPriorities));
    }

    if (filters?.zonaId) {
      q = query(q, where("zonaId", "==", filters.zonaId));
    }

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => 
      this.mapFirestoreToTask(doc.id, doc.data())
    );
  }

  async update(id: string, updates: Partial<Task>): Promise<Task> {
    const docRef = doc(this.tasksCollection, id);
    
    // Usar la nueva estructura de datos
    const updateData: any = {
      updatedAt: Timestamp.fromDate(new Date()),
    };

    // Actualizar campos usando la nueva estructura
    if (updates.estado !== undefined) {
      updateData.estado = updates.estado;
    }
    
    if (updates.prioridad !== undefined) {
      updateData.prioridad = updates.prioridad;
    }

    if (updates.titulo !== undefined) updateData.titulo = updates.titulo;
    if (updates.descripcion !== undefined) updateData.descripcion = updates.descripcion;
    if (updates.observaciones !== undefined) updateData.observaciones = updates.observaciones;
    if (updates.evidenciaUrl !== undefined) updateData.evidenciaUrl = updates.evidenciaUrl;

    // Convertir fechas
    if (updates.fecha !== undefined) {
      updateData.fecha = updates.fecha; // Ahora es string
    }
    if (updates.completedAt !== undefined && updates.completedAt) {
      updateData.completedAt = Timestamp.fromDate(new Date(updates.completedAt));
    }

    await updateDoc(docRef, updateData);

    // Obtener el documento actualizado
    const updatedDoc = await getDoc(docRef);
    return this.mapFirestoreToTask(updatedDoc.id, updatedDoc.data());
  }

  async delete(id: string): Promise<void> {
    const docRef = doc(this.tasksCollection, id);
    await deleteDoc(docRef);
  }

  async getTasksForToday(userId: string): Promise<Task[]> {
    // Obtener fecha actual en formato "dd/mm/yyyy"
    const today = new Date();
    const todayString = today.toLocaleDateString('es-ES'); // "15/10/2025"

    // Consulta sin orderBy para evitar necesidad de índice compuesto
    const q = query(
      this.tasksCollection,
      where("assignedTo", "==", userId),
      where("fecha", "==", todayString) // Solo filtros, sin orderBy
    );

    const querySnapshot = await getDocs(q);
    
    // Mapear y ordenar en memoria por hora
    const tasks = querySnapshot.docs.map(doc => 
      this.mapFirestoreToTask(doc.id, doc.data())
    );
    
    // Ordenar por hora en memoria (más eficiente para pocas tareas)
    return tasks.sort((a, b) => {
      const timeA = a.hora || "00:00";
      const timeB = b.hora || "00:00";
      return timeA.localeCompare(timeB);
    });
  }

  async getTasksByStatus(userId: string, status: Task["estado"]): Promise<Task[]> {
    // Mapear estado nuevo a estado antiguo para la consulta
    const oldStatus = status === "completa" ? "completed" :
                     status === "en_progreso" ? "in_progress" :
                     status === "cancelada" ? "cancelled" : "pending";

    const q = query(
      this.tasksCollection,
      where("assignedTo", "==", userId),
      where("status", "==", oldStatus),
      orderBy("createdAt", "desc")
    );

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => 
      this.mapFirestoreToTask(doc.id, doc.data())
    );
  }

  private mapFirestoreToTask(id: string, data: any): Task {
    // Mapear desde la nueva estructura de datos
    return {
      id,
      sedeId: data.sedeId || this.sedeId,
      zonaId: data.zonaId || "todas",
      assignedTo: data.assignedTo,
      assignedBy: data.assignedBy || "system",
      tareaBaseId: data.tareaBaseId || id,
      titulo: data.titulo || "Tarea",
      descripcion: data.descripcion,
      fecha: data.fecha || new Date().toLocaleDateString('es-ES'),
      hora: data.hora || "09:00",
      estado: data.estado || "pendiente",
      prioridad: data.prioridad || "media",
      evidenciaUrl: data.evidenciaUrl,
      observaciones: data.observaciones,
      createdAt: data.createdAt?.toDate()?.getTime() || Date.now(),
      updatedAt: data.updatedAt?.toDate()?.getTime() || Date.now(),
      completedAt: data.completedAt?.toDate()?.getTime(),
    };
  }
}
