import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { 
  useAuth, 
  FirebaseViajeRepository,
  FirebaseVehiculoRepository,
  FirebaseFacturaRepository,
  FirebaseAuthRepository,
  createTestViaje,
  uploadFacturaImage,
  CameraModal,
  EvidenceModal,
  type Viaje,
  type Vehiculo,
  type Factura,
  type User
} from "../../../index.js";
import { FacturaConfirmModal, type FacturaFormData } from "./FacturaConfirmModal";
import { extractFacturaData } from "../../../shared/services/facturaAIService";
import "../../dashboard/components/HomePage.css";
import "../../../shared/components/Modal.css";
import { Icon } from "@iconify/react";
import { Timestamp } from "firebase/firestore";

interface ViajesSummaryProps {}

export default function ViajesSummary({}: ViajesSummaryProps) {
  const { user } = useAuth();
  const [viajes, setViajes] = useState<Viaje[]>([]);
  const [vehiculos, setVehiculos] = useState<Map<string, Vehiculo>>(new Map());
  const [conductores, setConductores] = useState<User[]>([]);
  const [viajesPorConductor, setViajesPorConductor] = useState<Map<string, Viaje[]>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedViaje, setSelectedViaje] = useState<Viaje | null>(null);
  const [facturas, setFacturas] = useState<Factura[]>([]);
  const [showViajeDetail, setShowViajeDetail] = useState(false);
  const [facturaImageModal, setFacturaImageModal] = useState<{ isOpen: boolean; imageUrl: string; facturaTitle: string }>({
    isOpen: false,
    imageUrl: "",
    facturaTitle: ""
  });
  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [facturaConfirmOpen, setFacturaConfirmOpen] = useState(false);
  const [currentViajeFactura, setCurrentViajeFactura] = useState<Viaje | null>(null);
  const currentViajeRef = useRef<Viaje | null>(null); // Referencia estable del viaje
  const currentViajeIdRef = useRef<string | null>(null); // ID del viaje como respaldo final
  const [capturedFacturaImage, setCapturedFacturaImage] = useState<string | null>(null);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);
  const [uploadingFactura, setUploadingFactura] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [extractingData, setExtractingData] = useState(false);
  const [extractedData, setExtractedData] = useState<FacturaFormData | null>(null);

  const isDriver = user?.roles === "driver";
  const isAdminOrContador = user?.roles === "admin" || user?.roles === "contador";

  // Cargar datos según el rol
  useEffect(() => {
    if (!user) return;

    const loadData = async () => {
      try {
        setLoading(true);
        setError(null);

        if (isDriver) {
          // Para drivers: cargar todos los viajes asignados (activos y finalizados)
          const viajeRepo = new FirebaseViajeRepository();
          const vehiculoRepo = new FirebaseVehiculoRepository();
          
          const userViajes = await viajeRepo.getByDriver(user.uid);

          // Cargar vehículos asociados
          const vehiculosMap = new Map<string, Vehiculo>();
          for (const viaje of userViajes) {
            if (viaje.vehicleid && !vehiculosMap.has(viaje.vehicleid)) {
              const vehiculo = await vehiculoRepo.getById(viaje.vehicleid);
              if (vehiculo) {
                vehiculosMap.set(viaje.vehicleid, vehiculo);
              }
            }
          }

          setViajes(userViajes);
          setVehiculos(vehiculosMap);
        } else if (isAdminOrContador) {
          // Para admin/contador: cargar conductores y sus viajes
          const authRepo = new FirebaseAuthRepository();
          const viajeRepo = new FirebaseViajeRepository();
          const vehiculoRepo = new FirebaseVehiculoRepository();

          const allUsers = await authRepo.getAllUsers();
          const drivers = allUsers.filter(u => u.roles === "driver" && u.active);

          const viajesMap = new Map<string, Viaje[]>();
          const vehiculosMap = new Map<string, Vehiculo>();

          for (const driver of drivers) {
            const driverViajes = await viajeRepo.getByDriver(driver.uid, {
              status: ["programado", "en progreso"]
            });

            // Cargar vehículos
            for (const viaje of driverViajes) {
              if (viaje.vehicleid && !vehiculosMap.has(viaje.vehicleid)) {
                const vehiculo = await vehiculoRepo.getById(viaje.vehicleid);
                if (vehiculo) {
                  vehiculosMap.set(viaje.vehicleid, vehiculo);
                }
              }
            }

            viajesMap.set(driver.uid, driverViajes);
          }

          setConductores(drivers);
          setViajesPorConductor(viajesMap);
          setVehiculos(vehiculosMap);
        }
      } catch (err) {
        console.error("Error cargando datos:", err);
        setError("Error al cargar los datos");
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [user, isDriver, isAdminOrContador]);

  const handleIniciarViaje = async (viajeId: string) => {
    try {
      const viajeRepo = new FirebaseViajeRepository();
      await viajeRepo.iniciarViaje(viajeId);
      
      // Actualizar estado local
      setViajes(prev => prev.map(v => 
        v.id === viajeId 
          ? { ...v, status: "en progreso", inicio: Timestamp.now() }
          : v
      ));
    } catch (err) {
      console.error("Error iniciando viaje:", err);
      setError("Error al iniciar el viaje");
    }
  };

  const handleFinalizarViaje = async (viajeId: string) => {
    try {
      const viajeRepo = new FirebaseViajeRepository();
      await viajeRepo.finalizarViaje(viajeId);
      
      // Actualizar estado local
      setViajes(prev => prev.map(v => 
        v.id === viajeId 
          ? { ...v, status: "terminado", fin: Timestamp.now() }
          : v
      ));
    } catch (err) {
      console.error("Error finalizando viaje:", err);
      setError("Error al finalizar el viaje");
    }
  };

  const handleVerViaje = async (viaje: Viaje) => {
    setSelectedViaje(viaje);
    setShowViajeDetail(true);

    // Cargar facturas del viaje
    try {
      const facturaRepo = new FirebaseFacturaRepository();
      const viajeFacturas = await facturaRepo.getByViaje(viaje.id, user?.uid);
      setFacturas(viajeFacturas);
    } catch (err) {
      console.error("Error cargando facturas:", err);
    }
  };

  const handleOpenFacturaCamera = (viaje: Viaje) => {
    console.log("[ViajesSummary] Abriendo cámara para viaje:", viaje.id);
    setCurrentViajeFactura(viaje);
    currentViajeRef.current = viaje; // Guardar en ref también
    currentViajeIdRef.current = viaje.id; // Guardar ID como respaldo final
    setCapturedFacturaImage(null);
    setUploadedImageUrl(null);
    setExtractedData(null);
    setFacturaConfirmOpen(false);
    setCameraModalOpen(true);
  };

  const handleCameraConfirm = async (imageData: string) => {
    // Obtener viaje del estado o ref
    let viaje = currentViajeFactura || currentViajeRef.current;
    
    if (!viaje || !user) {
      console.error("[ViajesSummary] Faltan datos del viaje o usuario", {
        hasViajeState: !!currentViajeFactura,
        hasViajeRef: !!currentViajeRef.current,
        hasUser: !!user,
        viajeState: currentViajeFactura,
        viajeRef: currentViajeRef.current
      });
      alert("Error: No se puede procesar la factura sin datos del viaje");
      return;
    }

    // Asegurar que el viaje esté guardado en ambos lugares
    if (!currentViajeFactura) {
      console.log("[ViajesSummary] Restaurando viaje desde ref al estado");
      setCurrentViajeFactura(viaje);
    }
    if (!currentViajeRef.current) {
      console.log("[ViajesSummary] Guardando viaje en ref");
      currentViajeRef.current = viaje;
    }
    if (!currentViajeIdRef.current && viaje.id) {
      console.log("[ViajesSummary] Guardando ID del viaje en ref");
      currentViajeIdRef.current = viaje.id;
    }

    // Guardar una copia local para usar durante las operaciones asíncronas
    const viajeLocal: Viaje = { ...viaje };
    console.log("[ViajesSummary] Viaje guardado localmente:", viajeLocal.id);
    
    // Asegurar que el ID también esté guardado
    if (viajeLocal.id) {
      currentViajeIdRef.current = viajeLocal.id;
    }

    setCapturedFacturaImage(imageData);
    setCameraModalOpen(false);
    setUploadingImage(true);
    setExtractingData(true);
    setExtractedData(null);
    setUploadedImageUrl(null);

    try {
      // Asegurar que el viaje siga disponible después de cerrar el modal
      if (!currentViajeFactura) {
        setCurrentViajeFactura(viajeLocal);
      }
      if (!currentViajeRef.current) {
        currentViajeRef.current = viajeLocal;
      }
      
      // 1. Subir imagen a Storage primero
      const storagePath = `IA/facturas/${viajeLocal.vehicleid}/${viajeLocal.id}/factura_${Date.now()}.jpg`;
      console.log("[ViajesSummary] Subiendo imagen a Storage:", storagePath);
      
      const imagenUrl = await uploadFacturaImage(imageData, storagePath);
      console.log("[ViajesSummary] Imagen subida exitosamente:", imagenUrl);
      setUploadedImageUrl(imagenUrl);
      
      // Asegurar que el viaje siga disponible después de subir la imagen
      if (!currentViajeFactura) {
        setCurrentViajeFactura(viajeLocal);
      }
      if (!currentViajeRef.current) {
        currentViajeRef.current = viajeLocal;
      }

      // 2. Llamar al modelo de IA para extraer datos (usando la imagen base64)
      console.log("[ViajesSummary] Extrayendo datos de la factura con IA...");
      const aiResult = await extractFacturaData(imageData);

      if (aiResult.success && aiResult.data) {
        // Convertir los datos de IA al formato del formulario
        const formData: FacturaFormData = {
          categoria: aiResult.data.categoria || "other",
          fecha: aiResult.data.fecha || new Date().toISOString().split('T')[0],
          nit: aiResult.data.nit || "",
          razon: aiResult.data.razon || "",
          total: aiResult.data.total?.toString() || "",
          iva_porcentaje: aiResult.data.iva_porcentaje?.toString() || "",
          iva_valor: aiResult.data.iva_valor?.toString() || "",
        };
        setExtractedData(formData);
        console.log("[ViajesSummary] Datos extraídos:", formData);
      } else {
        console.warn("[ViajesSummary] No se pudieron extraer datos, usando formulario vacío");
        setExtractedData(null);
      }
    } catch (err) {
      console.error("[ViajesSummary] Error procesando factura:", err);
      const errorMessage = err instanceof Error ? err.message : "Error desconocido";
      alert(`Error al procesar la factura: ${errorMessage}`);
      setExtractedData(null);
    } finally {
      // Asegurar que el viaje esté disponible antes de abrir el modal
      if (!currentViajeFactura && currentViajeRef.current) {
        console.log("[ViajesSummary] Restaurando viaje desde ref antes de abrir modal");
        setCurrentViajeFactura(currentViajeRef.current);
      } else if (!currentViajeRef.current && currentViajeFactura) {
        console.log("[ViajesSummary] Guardando viaje en ref antes de abrir modal");
        currentViajeRef.current = currentViajeFactura;
      } else if (!currentViajeFactura && !currentViajeRef.current && viajeLocal) {
        console.log("[ViajesSummary] Restaurando viaje desde copia local");
        setCurrentViajeFactura(viajeLocal);
        currentViajeRef.current = viajeLocal;
      }
      
      setUploadingImage(false);
      setExtractingData(false);
      setFacturaConfirmOpen(true);
    }
  };

  const handleCloseFacturaFlow = () => {
    setCameraModalOpen(false);
    setFacturaConfirmOpen(false);
    setCapturedFacturaImage(null);
    setUploadedImageUrl(null);
    setCurrentViajeFactura(null);
    currentViajeRef.current = null; // Limpiar ref también
    currentViajeIdRef.current = null; // Limpiar ID ref también
    setUploadingFactura(false);
    setUploadingImage(false);
    setExtractingData(false);
    setExtractedData(null);
  };

  const handleFacturaConfirm = async (formData: FacturaFormData) => {
    // Intentar obtener el viaje de múltiples fuentes
    let viaje = currentViajeFactura || currentViajeRef.current;
    
    // Si aún no hay viaje, intentar obtenerlo usando el ID guardado
    if (!viaje && currentViajeIdRef.current && viajes.length > 0) {
      viaje = viajes.find(v => v.id === currentViajeIdRef.current) || null;
      if (viaje) {
        console.log("[ViajesSummary] Viaje restaurado desde ID ref:", viaje.id);
        setCurrentViajeFactura(viaje);
        currentViajeRef.current = viaje;
      }
    }
    
    // Si aún no hay viaje, intentar extraer el viajeId de la URL de la imagen
    if (!viaje && viajes.length > 0 && uploadedImageUrl) {
      const urlMatch = uploadedImageUrl.match(/facturas\/[^/]+\/([^/]+)\//);
      if (urlMatch && urlMatch[1]) {
        const viajeIdFromUrl = urlMatch[1];
        viaje = viajes.find(v => v.id === viajeIdFromUrl) || null;
        if (viaje) {
          console.log("[ViajesSummary] Viaje encontrado desde URL de imagen:", viaje.id);
          setCurrentViajeFactura(viaje);
          currentViajeRef.current = viaje;
          currentViajeIdRef.current = viaje.id;
        }
      }
    }
    
    if (!viaje || !uploadedImageUrl || !user) {
      console.error("[ViajesSummary] Faltan datos para guardar factura:", {
        hasViajeState: !!currentViajeFactura,
        hasViajeRef: !!currentViajeRef.current,
        hasViajeIdRef: !!currentViajeIdRef.current,
        viajeIdRef: currentViajeIdRef.current,
        hasImageUrl: !!uploadedImageUrl,
        hasUser: !!user,
        viajeState: currentViajeFactura,
        viajeRef: currentViajeRef.current,
        totalViajes: viajes.length
      });
      alert("Error: Faltan datos necesarios para guardar la factura. Por favor, intenta de nuevo.");
      return;
    }

    // Validar que el viaje tenga ID
    if (!viaje.id) {
      console.error("[ViajesSummary] El viaje no tiene ID", viaje);
      alert("Error: No se puede guardar la factura sin ID del viaje");
      return;
    }

    // Asegurar que el estado y ref estén actualizados
    if (!currentViajeFactura) {
      setCurrentViajeFactura(viaje);
    }
    if (!currentViajeRef.current) {
      currentViajeRef.current = viaje;
    }
    
    console.log("[ViajesSummary] Confirmando factura con viaje:", viaje.id);

    try {
      setUploadingFactura(true);
      
      console.log("[ViajesSummary] Iniciando guardado de factura:", {
        viajeId: viaje.id,
        vehicleId: viaje.vehicleid,
        driverId: user.uid,
        imagenUrl: uploadedImageUrl,
        categoria: formData.categoria
      });

      // Guardar datos en Firestore (la imagen ya está en Storage)
      const facturaRepo = new FirebaseFacturaRepository();
      const facturaData = {
        categoria: formData.categoria as "fuel" | "toll" | "meal" | "hotel" | "repair" | "other",
        driverid: user.uid,
        vehicleid: viaje.vehicleid,
        viajeid: viaje.id,
        fecha: formData.fecha ? Timestamp.fromDate(new Date(formData.fecha)) : Timestamp.now(),
        imagenid: uploadedImageUrl,
        iva_porcentaje: Number(formData.iva_porcentaje) || 0,
        iva_valor: Number(formData.iva_valor) || 0,
        total: Number(formData.total) || 0,
        nit: formData.nit || "",
        razon: formData.razon || "",
      };

      console.log("[ViajesSummary] Guardando factura en Firestore:", facturaData);
      const facturaGuardada = await facturaRepo.create(facturaData);
      console.log("[ViajesSummary] Factura guardada exitosamente:", facturaGuardada.id);

      // Actualizar vista si está viendo el viaje
      if (selectedViaje && selectedViaje.id === viaje.id) {
        await handleVerViaje(viaje);
      }

      // Recargar lista de viajes para reflejar cambios
      const viajeRepo = new FirebaseViajeRepository();
      const userViajes = await viajeRepo.getByDriver(user.uid, {
        status: ["programado", "en progreso"]
      });
      setViajes(userViajes);

      // Mostrar mensaje de éxito
      toast.success("✅ Factura guardada correctamente", {
        position: "top-right",
        autoClose: 3000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
        style: {
          backgroundColor: "#10b981",
          color: "white",
          fontSize: "16px",
          fontWeight: "500"
        }
      });

      handleCloseFacturaFlow();
    } catch (err) {
      console.error("[ViajesSummary] Error guardando factura:", err);
      const errorMessage = err instanceof Error ? err.message : "Error desconocido";
      toast.error(`❌ No se pudo guardar la factura: ${errorMessage}`, {
        position: "top-right",
        autoClose: 4000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true
      });
      setUploadingFactura(false);
    }
  };

  const formatTimestamp = (ts: Timestamp | null): string => {
    if (!ts) return "No definido";
    return ts.toDate().toLocaleString("es-ES");
  };

  const getConductorEstado = (driverId: string): string => {
    const viajes = viajesPorConductor.get(driverId) || [];
    const enProgreso = viajes.some(v => v.status === "en progreso");
    const programado = viajes.some(v => v.status === "programado");

    if (enProgreso) return "En viaje";
    if (programado) return "Con viaje programado";
    return "Sin viaje activo";
  };

  const getConductorVehiculo = (driverId: string): string => {
    const viajes = viajesPorConductor.get(driverId) || [];
    if (viajes.length === 0) return "Sin vehículo asignado";
    
    const viajeActivo = viajes.find(v => v.status === "en progreso" || v.status === "programado");
    if (!viajeActivo) return "Sin vehículo asignado";
    
    const vehiculo = vehiculos.get(viajeActivo.vehicleid);
    return vehiculo ? vehiculo.placa : "Sin vehículo asignado";
  };

  const navigate = useNavigate();
  const viajesActivos = viajes.filter(v => v.status === "programado" || v.status === "en progreso");
  const resumenViajes = viajesActivos.slice(0, 5);
  const tieneMasViajes = viajesActivos.length > 5;

  return (
    <div className="tasks-summary">
      {/* Header del resumen */}
      <div className="tasks-header">
        <h2 className="tasks-title">
          {isDriver ? "Tus Viajes" : "Conductores"}
        </h2>
        {isDriver && (
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <button
              onClick={() => navigate("/viajes")}
              style={{
                padding: "8px 16px",
                backgroundColor: "#1D4ED8",
                color: "white",
                border: "none",
                borderRadius: "4px",
                cursor: "pointer",
                fontSize: "12px",
                opacity: tieneMasViajes ? 1 : 0.6
              }}
            >
              Ver todos
            </button>
            <button
              onClick={async () => {
                try {
                  await createTestViaje();
                  window.location.reload();
                } catch (error) {
                  console.error("Error creando viaje:", error);
                  alert("Error al crear viaje de prueba. Ver consola para más detalles.");
                }
              }}
              style={{
                padding: "8px 16px",
                backgroundColor: "#4CAF50",
                color: "white",
                border: "none",
                borderRadius: "4px",
                cursor: "pointer",
                fontSize: "12px"
              }}
              title="Crear viaje de prueba"
            >
              + Viaje Test
            </button>
          </div>
        )}
      </div>

      {/* Estado de carga */}
      {loading && (
        <div className="empty-state">
          <div className="loading-spinner"></div>
          <p className="empty-title">Cargando...</p>
        </div>
      )}

      {/* Estado de error */}
      {error && (
        <div className="empty-state">
          <p className="empty-title" style={{ color: '#ef4444' }}>{error}</p>
        </div>
      )}

      {/* Lista de viajes para drivers */}
      {!loading && !error && isDriver && (
        <div className="tasks-list">
          {viajes.length === 0 ? (
            <div className="empty-state">
              <Icon icon="tabler:route" width="64" height="64" color="#ccc" />
              <p className="empty-title">No tienes viajes asignados por ahora</p>
            </div>
          ) : (
            resumenViajes.map((viaje) => {
              const vehiculo = vehiculos.get(viaje.vehicleid);
              return (
                <div key={viaje.id} className="task-item">
                  <div className="task-main-content">
                    <div className="task-content">
                      <button
                        className="task-title-button"
                        onClick={() => handleVerViaje(viaje)}
                        title="Ver detalles del viaje"
                      >
                        <p className="task-title">
                          {viaje.route.from} → {viaje.route.to}
                        </p>
                        <p className="task-time">
                          Vehículo: {vehiculo?.placa || "N/A"}
                        </p>
                        <span className={`priority-badge priority-${viaje.status === "en progreso" ? "alta" : "media"}`}>
                          {viaje.status.toUpperCase()}
                        </span>
                      </button>
                    </div>

                    {/* Botones de acción según estado */}
                    {viaje.status === "programado" && (
                      <button
                        className="evidence-button"
                        onClick={() => handleIniciarViaje(viaje.id)}
                        title="Iniciar viaje"
                      >
                        <Icon icon="tabler:play" width="24" height="24" color="green" />
                      </button>
                    )}

                    {viaje.status === "en progreso" && (
                      <button
                        className="evidence-button"
                        style={{ backgroundColor: "#f59e0b" }}
                        onClick={() => handleOpenFacturaCamera(viaje)}
                        title="Subir factura"
                      >
                        <Icon icon="tabler:receipt" width="24" height="24" color="white" />
                      </button>
                    )}

                    {viaje.status === "en progreso" && (
                      <button
                        className="evidence-button"
                        onClick={() => handleFinalizarViaje(viaje.id)}
                        title="Finalizar viaje"
                      >
                        <Icon icon="tabler:square" width="24" height="24" color="red" />
                      </button>
                    )}

                    <div
                      className={`task-status ${viaje.status === "terminado" ? "completed" : "pending"}`}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Lista de conductores para admin/contador */}
      {!loading && !error && isAdminOrContador && (
        <div className="tasks-list" style={{ maxHeight: "400px", overflowY: "auto" }}>
          {conductores.length === 0 ? (
            <div className="empty-state">
              <Icon icon="tabler:user-off" width="64" height="64" color="#ccc" />
              <p className="empty-title">No hay conductores disponibles</p>
            </div>
          ) : (
            conductores.map((conductor) => {
              const estado = getConductorEstado(conductor.uid);
              const vehiculo = getConductorVehiculo(conductor.uid);
              const viajes = viajesPorConductor.get(conductor.uid) || [];

              return (
                <div key={conductor.uid} className="task-item">
                  <div className="task-main-content">
                    <div className="task-content">
                      <button
                        className="task-title-button"
                        onClick={() => {
                          // TODO: Abrir vista de detalles del conductor
                          console.log("Ver detalles de conductor:", conductor.uid);
                        }}
                        title="Ver detalles del conductor"
                      >
                        <p className="task-title">{conductor.name}</p>
                        <p className="task-time">Vehículo: {vehiculo}</p>
                        <span className={`priority-badge priority-${estado === "En viaje" ? "alta" : "media"}`}>
                          {estado}
                        </span>
                      </button>
                    </div>

                    <div
                      className={`task-status ${estado === "En viaje" ? "completed" : "pending"}`}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Modal de detalle de viaje */}
      {showViajeDetail && selectedViaje && (
        <div className="modal-overlay" onClick={() => setShowViajeDetail(false)}>
          <div className="modal-container" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Detalles del Viaje</h3>
              <button className="modal-close-btn" onClick={() => setShowViajeDetail(false)}>
                <Icon icon="tabler:x" width="24" height="24" />
              </button>
            </div>
            <div className="modal-content">
              <p><strong>Ruta:</strong> {selectedViaje.route.from} → {selectedViaje.route.to}</p>
              <p><strong>Estado:</strong> {selectedViaje.status}</p>
              <p><strong>Inicio programado:</strong> {formatTimestamp(selectedViaje.inicio_programado)}</p>
              <p><strong>Fin programado:</strong> {formatTimestamp(selectedViaje.fin_programado)}</p>
              {selectedViaje.inicio && (
                <p><strong>Inicio real:</strong> {formatTimestamp(selectedViaje.inicio)}</p>
              )}
              {selectedViaje.fin && (
                <p><strong>Fin real:</strong> {formatTimestamp(selectedViaje.fin)}</p>
              )}
              
              <h4 style={{ marginTop: "20px" }}>Facturas ({facturas.length})</h4>
              {facturas.length === 0 ? (
                <p>No hay facturas para este viaje</p>
              ) : (
                <div>
                  {facturas.map((factura) => (
                    <div key={factura.id} style={{ 
                      marginBottom: "15px", 
                      padding: "15px", 
                      border: "1px solid #e5e7eb", 
                      borderRadius: "12px",
                      backgroundColor: "#f9fafb"
                    }}>
                      <div style={{ display: "flex", gap: "15px", alignItems: "flex-start" }}>
                        {/* Imagen de la factura */}
                        {factura.imagenid && (
                          <div style={{ flexShrink: 0 }}>
                            <img
                              src={factura.imagenid}
                              alt={`Factura ${factura.categoria}`}
                              style={{
                                width: "120px",
                                height: "120px",
                                objectFit: "cover",
                                borderRadius: "8px",
                                cursor: "pointer",
                                border: "2px solid #e5e7eb",
                                transition: "all 0.2s"
                              }}
                              onClick={() => setFacturaImageModal({
                                isOpen: true,
                                imageUrl: factura.imagenid,
                                facturaTitle: `Factura ${factura.categoria} - ${factura.razon || "Sin razón social"}`
                              })}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.borderColor = "#1D4ED8";
                                e.currentTarget.style.transform = "scale(1.05)";
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.borderColor = "#e5e7eb";
                                e.currentTarget.style.transform = "scale(1)";
                              }}
                              onError={(e) => {
                                const target = e.target as HTMLImageElement;
                                target.style.display = "none";
                              }}
                            />
                            <p style={{ 
                              fontSize: "12px", 
                              color: "#6b7280", 
                              marginTop: "4px",
                              textAlign: "center",
                              cursor: "pointer"
                            }}
                            onClick={() => setFacturaImageModal({
                              isOpen: true,
                              imageUrl: factura.imagenid,
                              facturaTitle: `Factura ${factura.categoria} - ${factura.razon || "Sin razón social"}`
                            })}
                            >
                              Click para ampliar
                            </p>
                          </div>
                        )}
                        
                        {/* Información de la factura */}
                        <div style={{ flex: 1 }}>
                          <p><strong>Categoría:</strong> <span style={{ textTransform: "capitalize" }}>{factura.categoria}</span></p>
                          <p><strong>Total:</strong> ${factura.total.toLocaleString()} COP</p>
                          {factura.nit && <p><strong>NIT:</strong> {factura.nit}</p>}
                          {factura.razon && <p><strong>Razón Social:</strong> {factura.razon}</p>}
                          {factura.iva_valor > 0 && (
                            <p><strong>IVA:</strong> ${factura.iva_valor.toLocaleString()} COP ({factura.iva_porcentaje}%)</p>
                          )}
                          {factura.fecha && (
                            <p><strong>Fecha:</strong> {formatTimestamp(factura.fecha)}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Camera Modal */}
      <CameraModal
        isOpen={cameraModalOpen}
        onClose={handleCloseFacturaFlow}
        onConfirm={handleCameraConfirm}
        taskTitle={currentViajeFactura ? `${currentViajeFactura.route.from} → ${currentViajeFactura.route.to}` : ""}
      />

      {/* Factura confirm modal */}
      <FacturaConfirmModal
        isOpen={facturaConfirmOpen}
        onClose={handleCloseFacturaFlow}
        onConfirm={handleFacturaConfirm}
        imagePreview={capturedFacturaImage}
        imageUrl={uploadedImageUrl}
        userId={user?.uid || null}
        viajeId={currentViajeFactura?.id || null}
        loading={uploadingFactura}
        uploadingImage={uploadingImage}
        extractingData={extractingData}
        initialData={extractedData}
      />

      {/* Modal para ver imagen de factura ampliada */}
      <EvidenceModal
        isOpen={facturaImageModal.isOpen}
        onClose={() => setFacturaImageModal({ isOpen: false, imageUrl: "", facturaTitle: "" })}
        imageUrl={facturaImageModal.imageUrl}
        taskTitle={facturaImageModal.facturaTitle}
      />
    </div>
  );
}

