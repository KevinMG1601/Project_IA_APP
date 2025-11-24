import { useState, useEffect } from "react";
import { 
  useAuth, 
  FirebaseTaskRepository, 
  GetTasksForToday, 
  CameraModal, 
  EvidenceModal, 
  uploadTaskEvidence, 
  type Task, 
  formatTimeString
} from "../../../index.js";
import "../../dashboard/components/HomePage.css";
import { Icon } from "@iconify/react";

interface TasksSummaryProps {
  // Mantener compatibilidad con props opcionales
  tasks?: Task[];
}

export default function TasksSummary({ tasks }: TasksSummaryProps) {
  const { user } = useAuth();
  const [localTasks, setLocalTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cameraModal, setCameraModal] = useState<{
    isOpen: boolean;
    taskId: string;
    taskTitle: string;
  }>({
    isOpen: false,
    taskId: "",
    taskTitle: ""
  });
  const [evidenceModal, setEvidenceModal] = useState<{
    isOpen: boolean;
    imageUrl: string;
    taskTitle: string;
  }>({
    isOpen: false,
    imageUrl: "",
    taskTitle: ""
  });
  const [uploading, setUploading] = useState(false);
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);

  // Cargar tareas del usuario
  useEffect(() => {
    if (!user) return;

    const loadTasks = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Obtener sede del usuario (primera sede o "norte" por defecto)
        const userSede = user.sedes && user.sedes.length > 0 && !user.sedes.includes("todas") 
          ? user.sedes[0] 
          : "norte";
        
        const taskRepository = new FirebaseTaskRepository(userSede);
        const getTasksForToday = new GetTasksForToday(taskRepository);
        const userTasks = await getTasksForToday.execute(user.uid);
        
        setLocalTasks(userTasks);
      } catch (err) {
        console.error("Error cargando tareas:", err);
        setError("Error al cargar las tareas");
        // Usar tareas de ejemplo si hay error
        setLocalTasks(tasks || []);
      } finally {
        setLoading(false);
      }
    };

    loadTasks();
  }, [user, tasks]);

  const toggleTask = async (taskId: string) => {
    const task = localTasks.find(t => t.id === taskId);
    if (!task) return;

    // Si la tarea está pendiente y queremos completarla, requerir evidencia
    if (task.estado === "pendiente") {
      setCameraModal({
        isOpen: true,
        taskId: taskId,
        taskTitle: task.titulo
      });
    } else {
      console.log("Tarea ya completada.");
    }
  };

  const toggleTaskDescription = (taskId: string) => {
    // Si la tarea ya está expandida, la contraemos
    // Si no está expandida, la expandimos (cerrando cualquier otra que esté abierta)
    setExpandedTaskId(expandedTaskId === taskId ? null : taskId);
  };

  const updateTaskStatus = async (taskId: string, newStatus: Task["estado"], evidenciaUrl: string | undefined) => {
    try {
      // Obtener sede del usuario (primera sede o "norte" por defecto)
      const userSede = user?.sedes && user.sedes.length > 0 && !user.sedes.includes("todas") 
        ? user.sedes[0] 
        : "norte";
      
      const taskRepository = new FirebaseTaskRepository(userSede);
      
      const updates = {
        estado: newStatus,
        completedAt: newStatus === "completa" ? Date.now() : undefined,
        evidenciaUrl: evidenciaUrl,
      };

      await taskRepository.update(taskId, updates);

      setLocalTasks(prevTasks =>
        prevTasks.map(t =>
          t.id === taskId 
            ? { 
                ...t, 
                estado: newStatus,
                completedAt: updates.completedAt,
                evidenciaUrl: evidenciaUrl,
                updatedAt: Date.now()
              } 
            : t
        )
      );
    } catch (err) {
      console.error("Error actualizando tarea:", err);
      setError("Error al actualizar la tarea");
    }
  };

  const compressImage = (imageData: string): string => {
    // Si la imagen es muy grande, comprimirla más
    const maxSize = 2000000; // ~2MB en bytes (aumentado)
    const currentSize = new Blob([imageData]).size;
    
    if (currentSize <= maxSize) {
      return imageData;
    }
    
    // Crear canvas para comprimir
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return imageData;
    
    const img = new Image();
    img.onload = () => {
      // Redimensionar menos agresivamente para mantener calidad
      const maxWidth = 1280; // Aumentado de 600
      const maxHeight = 920; // Aumentado de 400
      let { width, height } = img;
      
      if (width > height) {
        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }
      } else {
        if (height > maxHeight) {
          width = (width * maxHeight) / height;
          height = maxHeight;
        }
      }
      
      canvas.width = width;
      canvas.height = height;
      ctx.drawImage(img, 0, 0, width, height);
    };
    
    img.src = imageData;
    return canvas.toDataURL('image/jpeg', 0.9); // 90% de calidad
  };

  const handleCameraConfirm = async (imageData: string) => {
    if (!user) return;
    
    try {
      setUploading(true);
      setError(null);
      
      console.log(`[TasksSummary] Subiendo evidencia para tarea ${cameraModal.taskId}`);
      
      // Comprimir imagen si es muy grande
      const compressedImage = compressImage(imageData);
      const imageSize = new Blob([compressedImage]).size;
      console.log(`[TasksSummary] Tamaño de imagen: ${Math.round(imageSize / 1024)}KB`);
      
      // Subir a Firebase Storage (como tu código JS original)
      const imageUrl = await uploadTaskEvidence(
        compressedImage,
        cameraModal.taskId
      );
      
      console.log(`[TasksSummary] Evidencia subida a Storage: ${imageUrl}`);
      
      // Actualizar tarea con la URL de la imagen
      await updateTaskStatus(cameraModal.taskId, "completa", imageUrl);
      
      console.log(`[TasksSummary] Evidencia guardada exitosamente`);
      
      // Cerrar modal
      setCameraModal({ isOpen: false, taskId: "", taskTitle: "" });
      
    } catch (err) {
      console.error("Error guardando evidencia:", err);
      setError("Error al guardar la evidencia. Intenta nuevamente.");
    } finally {
      setUploading(false);
    }
  };

  const handleCameraClose = () => {
    setCameraModal({ isOpen: false, taskId: "", taskTitle: "" });
  };

  const handleViewEvidence = (imageUrl: string, taskTitle: string) => {
    setEvidenceModal({
      isOpen: true,
      imageUrl,
      taskTitle
    });
  };

  const handleEvidenceClose = () => {
    setEvidenceModal({ isOpen: false, imageUrl: "", taskTitle: "" });
  };

  const completedCount = localTasks.filter(task => task.estado === "completa").length;
  const totalCount = localTasks.length;

  return (
    <div className="tasks-summary">
      {/* Header del resumen */}
      <div className="tasks-header">
        <h2 className="tasks-title">Tareas Del Dia</h2>
      </div>

      {/* Contador de progreso */}
      <div className="progress-container">
        <div className="progress-info">
          <span>Progreso del día</span>
          <span>{completedCount}/{totalCount} completadas</span>
        </div>
        <div className="progress-bar">
          <div
            className="progress-fill"
            style={{ width: `${(completedCount / totalCount) * 100}%` }}
          />
        </div>
      </div>

      {/* Estado de carga */}
      {loading && (
        <div className="empty-state">
          <div className="loading-spinner"></div>
          <p className="empty-title">Cargando tareas...</p>
        </div>
      )}

      {/* Estado de error */}
      {error && (
        <div className="empty-state">
          <p className="empty-title" style={{ color: '#ef4444' }}>{error}</p>
        </div>
      )}

      {/* Lista de tareas con scroll */}
      {!loading && !error && (
        <div className="tasks-list">
          <div>
            {localTasks.map((task) => (
              <div key={task.id} className="task-item">
                <div className="task-main-content">
                  {/* Checkbox */}
                  <button
                    onClick={() => toggleTask(task.id)}
                    className={`task-checkbox ${task.estado === 'completa' ? 'completed locked' : ''}`}
                    disabled={task.estado === 'completa'}
                    title={task.estado === 'completa' ? 'Tarea ya completada.' : 'Completar tarea'}
                  >
                    {task.estado === 'completa' && (
                      <svg
                        className="task-checkbox-icon"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                          clipRule="evenodd"
                        />
                      </svg>
                    )}
                  </button>

                  {/* Contenido de la tarea */}
                  <div className="task-content">
                    <button
                      className="task-title-button"
                      onClick={() => toggleTaskDescription(task.id)}
                      title="Ver descripción de la tarea"
                    >
                      <p className={`task-title ${task.estado === 'completa' ? 'completed' : ''}`}>
                        {task.titulo}
                      </p>
                      {task.hora && (
                        <p className="task-time">
                          {formatTimeString(task.hora)}
                        </p>
                      )}
                      {task.prioridad && task.prioridad !== 'media' && (
                        <span className={`priority-badge priority-${task.prioridad}`}>
                          {task.prioridad.toUpperCase()}
                        </span>
                      )}
                    </button>
                  </div>

                  {/* Botón de evidencia para tareas completadas */}
                  {task.estado === 'completa' && task.evidenciaUrl && (
                    <button
                      className="evidence-button"
                      onClick={() => handleViewEvidence(task.evidenciaUrl!, task.titulo)}
                      title="Ver evidencia"
                    >
                      <Icon icon="tabler:photo" width="24" height="24" color="black"></Icon>
                    </button>
                  )}

                  {/* Indicador de estado */}
                  <div
                    className={`task-status ${task.estado === 'completa' ? 'completed' : 'pending'}`}
                  />
                </div>

                {/* Descripción expandible */}
                {expandedTaskId === task.id && task.descripcion && (
                  <div className="task-description">
                    <p className="task-description-text">{task.descripcion}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Mensaje si no hay tareas */}
      {!loading && !error && localTasks.length === 0 && (
        <div className="empty-state">
          <svg
            className="empty-icon"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
            />
          </svg>
          <p className="empty-title">No hay tareas para hoy</p>
          <p className="empty-subtitle">¡Agrega tu primera tarea!</p>
        </div>
      )}

      {/* Modal de cámara para evidencia */}
      <CameraModal
        isOpen={cameraModal.isOpen}
        onClose={handleCameraClose}
        onConfirm={handleCameraConfirm}
        taskTitle={cameraModal.taskTitle}
        uploading={uploading}
      />

      {/* Modal de evidencia */}
      <EvidenceModal
        isOpen={evidenceModal.isOpen}
        onClose={handleEvidenceClose}
        imageUrl={evidenceModal.imageUrl}
        taskTitle={evidenceModal.taskTitle}
      />
    </div>
  );
}
