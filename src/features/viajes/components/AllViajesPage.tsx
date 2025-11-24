import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  useAuth,
  FirebaseViajeRepository,
  FirebaseVehiculoRepository,
  FirebaseFacturaRepository,
  CameraModal,
  uploadFacturaImage,
  EvidenceModal,
  type Viaje,
  type Vehiculo,
  type Factura
} from "../../../index";
import { FacturaConfirmModal, type FacturaFormData } from "./FacturaConfirmModal";
import "../../dashboard/components/HomePage.css";
import "../../../shared/components/Modal.css";
import { Icon } from "@iconify/react";
import { Timestamp } from "firebase/firestore";

export default function AllViajesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [viajes, setViajes] = useState<Viaje[]>([]);
  const [vehiculos, setVehiculos] = useState<Map<string, Vehiculo>>(new Map());
  const [facturas, setFacturas] = useState<Factura[]>([]);
  const [selectedViaje, setSelectedViaje] = useState<Viaje | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [facturaImageModal, setFacturaImageModal] = useState<{ isOpen: boolean; imageUrl: string; facturaTitle: string }>({
    isOpen: false,
    imageUrl: "",
    facturaTitle: ""
  });
  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [facturaConfirmOpen, setFacturaConfirmOpen] = useState(false);
  const [currentViajeFactura, setCurrentViajeFactura] = useState<Viaje | null>(null);
  const currentViajeRef = useRef<Viaje | null>(null); // Referencia estable del viaje
  const [capturedFacturaImage, setCapturedFacturaImage] = useState<string | null>(null);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);
  const [uploadingFactura, setUploadingFactura] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  useEffect(() => {
    if (!user) return;
    if (user.roles !== "driver") {
      setError("Solo los conductores pueden ver sus viajes.");
      setLoading(false);
      return;
    }

    const loadViajes = async () => {
      try {
        setLoading(true);
        setError(null);
        const viajeRepo = new FirebaseViajeRepository();
        const vehiculoRepo = new FirebaseVehiculoRepository();

        const data = await viajeRepo.getByDriver(user.uid);
        const vehiculosMap = new Map<string, Vehiculo>();

        for (const viaje of data) {
          if (viaje.vehicleid && !vehiculosMap.has(viaje.vehicleid)) {
            const vehiculo = await vehiculoRepo.getById(viaje.vehicleid);
            if (vehiculo) vehiculosMap.set(viaje.vehicleid, vehiculo);
          }
        }

        setViajes(data);
        setVehiculos(vehiculosMap);
      } catch (err) {
        console.error("Error cargando viajes:", err);
        setError("No se pudieron cargar los viajes.");
      } finally {
        setLoading(false);
      }
    };

    loadViajes();
  }, [user]);

  const handleVerViaje = async (viaje: Viaje) => {
    setSelectedViaje(viaje);
    try {
      const facturaRepo = new FirebaseFacturaRepository();
      const viajeFacturas = await facturaRepo.getByViaje(viaje.id, user?.uid);
      setFacturas(viajeFacturas);
    } catch (err) {
      console.error("Error cargando facturas:", err);
    }
  };

  const handleCloseDetail = () => {
    setSelectedViaje(null);
    setFacturas([]);
  };

  const handleOpenFacturaCamera = (viaje: Viaje) => {
    setCurrentViajeFactura(viaje);
    currentViajeRef.current = viaje; // Guardar en ref también
    setCapturedFacturaImage(null);
    setUploadedImageUrl(null);
    setFacturaConfirmOpen(false);
    setCameraModalOpen(true);
  };

  const handleCameraConfirm = async (imageData: string) => {
    // Usar ref como respaldo si el estado se perdió
    const viaje = currentViajeFactura || currentViajeRef.current;
    
    if (!viaje || !user) {
      console.error("[AllViajesPage] Faltan datos del viaje o usuario", {
        hasViajeState: !!currentViajeFactura,
        hasViajeRef: !!currentViajeRef.current,
        hasUser: !!user
      });
      alert("Error: No se puede procesar la factura sin datos del viaje");
      return;
    }

    // Asegurar que el estado esté actualizado
    if (!currentViajeFactura) {
      setCurrentViajeFactura(viaje);
    }

    setCapturedFacturaImage(imageData);
    setCameraModalOpen(false);
    setUploadingImage(true);
    setUploadedImageUrl(null);

    try {
      
      // Subir imagen a Storage primero
      const storagePath = `IA/facturas/${viaje.vehicleid}/${viaje.id}/factura_${Date.now()}.jpg`;
      console.log("[AllViajesPage] Subiendo imagen a Storage:", storagePath);
      
      const imagenUrl = await uploadFacturaImage(imageData, storagePath);
      console.log("[AllViajesPage] Imagen subida exitosamente:", imagenUrl);
      setUploadedImageUrl(imagenUrl);
    } catch (err) {
      console.error("[AllViajesPage] Error subiendo imagen:", err);
      const errorMessage = err instanceof Error ? err.message : "Error desconocido";
      alert(`Error al subir la imagen: ${errorMessage}`);
    } finally {
      setUploadingImage(false);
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
    setUploadingFactura(false);
    setUploadingImage(false);
  };

  const handleFacturaConfirm = async (formData: FacturaFormData) => {
    // Usar ref como respaldo si el estado se perdió
    const viaje = currentViajeFactura || currentViajeRef.current;
    
    if (!viaje || !uploadedImageUrl || !user) {
      console.error("[AllViajesPage] Faltan datos para guardar factura:", {
        hasViajeState: !!currentViajeFactura,
        hasViajeRef: !!currentViajeRef.current,
        hasImageUrl: !!uploadedImageUrl,
        hasUser: !!user
      });
      alert("Error: Faltan datos necesarios para guardar la factura");
      return;
    }

    // Validar que el viaje tenga ID
    if (!viaje.id) {
      console.error("[AllViajesPage] El viaje no tiene ID");
      alert("Error: No se puede guardar la factura sin ID del viaje");
      return;
    }

    // Asegurar que el estado esté actualizado
    if (!currentViajeFactura) {
      setCurrentViajeFactura(viaje);
    }

    try {
      setUploadingFactura(true);
      const facturaRepo = new FirebaseFacturaRepository();

      // Guardar datos en Firestore (la imagen ya está en Storage)
      await facturaRepo.create({
        categoria: formData.categoria,
        driverid: user.uid,
        vehicleid: viaje.vehicleid,
        viajeid: viaje.id,
        fecha: formData.fecha ? Timestamp.fromDate(new Date(formData.fecha)) : Timestamp.now(),
        imagenid: uploadedImageUrl,
        iva_porcentaje: Number(formData.iva_porcentaje) || 0,
        iva_valor: Number(formData.iva_valor) || 0,
        total: Number(formData.total) || 0,
        nit: formData.nit,
        razon: formData.razon,
      });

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

      if (selectedViaje && selectedViaje.id === viaje.id) {
        handleVerViaje(viaje);
      }
    } catch (err) {
      console.error("Error guardando factura:", err);
      const errorMessage = err instanceof Error ? err.message : "Error desconocido";
      toast.error(`❌ No se pudo guardar la factura: ${errorMessage}`, {
        position: "top-right",
        autoClose: 4000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true
      });
    } finally {
      handleCloseFacturaFlow();
    }
  };

  const formatTimestamp = (ts: Timestamp | null): string => {
    if (!ts) return "No definido";
    return ts.toDate().toLocaleString("es-ES");
  };

  const viajesActivos = viajes.filter(v => v.status === "programado" || v.status === "en progreso");
  const viajesCompletados = viajes.filter(v => v.status === "terminado" || v.status === "cancelado");

  return (
    <div className="home-page">
      <div className="home-container">
        <div className="tasks-header">
          <h2 className="tasks-title">Todos tus viajes</h2>
          <button
            onClick={() => navigate(-1)}
            style={{
              padding: "8px 16px",
              backgroundColor: "#111827",
              color: "white",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
              fontSize: "12px"
            }}
          >
            ← Volver
          </button>
        </div>

        {loading && (
          <div className="empty-state">
            <div className="loading-spinner" />
            <p className="empty-title">Cargando viajes...</p>
          </div>
        )}

        {error && !loading && (
          <div className="empty-state">
            <p className="empty-title" style={{ color: "#ef4444" }}>{error}</p>
          </div>
        )}

        {!loading && !error && (
          <>
            <section className="tasks-list">
              <h3>Viajes actuales</h3>
              {viajesActivos.length === 0 ? (
                <div className="empty-state">
                  <Icon icon="tabler:route" width="64" height="64" color="#ccc" />
                  <p className="empty-title">No tienes viajes activos.</p>
                </div>
              ) : (
                viajesActivos.map(viaje => (
                  <div key={viaje.id} className="task-item">
                    <div className="task-main-content">
                      <div>
                        <p className="task-title">{viaje.route.from} → {viaje.route.to}</p>
                        <p className="task-time">
                          Estado: {viaje.status.toUpperCase()} • Vehículo: {vehiculos.get(viaje.vehicleid)?.placa || "N/A"}
                        </p>
                      </div>
                      <div style={{ display: "flex", gap: "0.5rem" }}>
                        <button className="login-button" onClick={() => handleVerViaje(viaje)}>
                          Ver detalles
                        </button>
                        {viaje.status === "en progreso" && (
                          <button
                            className="login-button"
                            style={{ backgroundColor: "#f59e0b" }}
                            onClick={() => handleOpenFacturaCamera(viaje)}
                          >
                            Subir factura
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </section>

            <section className="tasks-list" style={{ marginTop: "1.5rem" }}>
              <h3>Viajes finalizados</h3>
              {viajesCompletados.length === 0 ? (
                <div className="empty-state">
                  <Icon icon="tabler:check" width="64" height="64" color="#ccc" />
                  <p className="empty-title">Aún no has finalizado viajes.</p>
                </div>
              ) : (
                viajesCompletados.map(viaje => (
                  <div key={viaje.id} className="task-item">
                    <div className="task-main-content">
                      <div>
                        <p className="task-title">{viaje.route.from} → {viaje.route.to}</p>
                        <p className="task-time">
                          Finalizó: {formatTimestamp(viaje.fin)} • Vehículo: {vehiculos.get(viaje.vehicleid)?.placa || "N/A"}
                        </p>
                      </div>
                      <button className="login-button" onClick={() => handleVerViaje(viaje)}>
                        Ver detalles
                      </button>
                    </div>
                  </div>
                ))
              )}
            </section>
          </>
        )}
      </div>

      {/* Modal de detalles */}
      {selectedViaje && (
        <div className="modal-overlay" onClick={handleCloseDetail}>
          <div className="modal-container" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Detalles del viaje</h3>
              <button className="modal-close-btn" onClick={handleCloseDetail}>
                <Icon icon="tabler:x" width="24" height="24" />
              </button>
            </div>
            <div className="modal-content">
              <p><strong>Ruta:</strong> {selectedViaje.route.from} → {selectedViaje.route.to}</p>
              <p><strong>Estado:</strong> {selectedViaje.status}</p>
              <p><strong>Inicio programado:</strong> {formatTimestamp(selectedViaje.inicio_programado)}</p>
              <p><strong>Fin programado:</strong> {formatTimestamp(selectedViaje.fin_programado)}</p>
              {selectedViaje.inicio && <p><strong>Inicio real:</strong> {formatTimestamp(selectedViaje.inicio)}</p>}
              {selectedViaje.fin && <p><strong>Fin real:</strong> {formatTimestamp(selectedViaje.fin)}</p>}

              <h4 style={{ marginTop: "20px" }}>Facturas ({facturas.length})</h4>
              {facturas.length === 0 ? (
                <p>No hay facturas para este viaje.</p>
              ) : (
                facturas.map(factura => (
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
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <CameraModal
        isOpen={cameraModalOpen}
        onClose={handleCloseFacturaFlow}
        onConfirm={handleCameraConfirm}
        taskTitle={currentViajeFactura ? `${currentViajeFactura.route.from} → ${currentViajeFactura.route.to}` : ""}
      />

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

