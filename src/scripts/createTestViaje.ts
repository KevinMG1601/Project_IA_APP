import { 
  FirebaseViajeRepository, 
  FirebaseVehiculoRepository,
  auth
} from "../index";
import { Timestamp } from "firebase/firestore";

/**
 * Script para crear un viaje de prueba
 * Ejecutar desde la consola del navegador o crear un botón temporal
 */
export async function createTestViaje() {
  try {
    console.log("🚀 Creando viaje de prueba...");

    // 1. Obtener el usuario actual
    const currentUser = auth.currentUser;
    if (!currentUser) {
      throw new Error("No hay usuario autenticado. Por favor inicia sesión primero.");
    }

    const userId = currentUser.uid;
    console.log("👤 Usuario actual:", userId);

    // 2. Verificar o crear un vehículo de prueba
    const vehiculoRepo = new FirebaseVehiculoRepository();
    const vehiculos = await vehiculoRepo.getAll({ active: true });
    
    let vehiculoId: string;
    
    if (vehiculos.length === 0) {
      console.log("🚗 No hay vehículos, creando uno de prueba...");
      const nuevoVehiculo = await vehiculoRepo.create({
        active: true,
        marca: "Toyota",
        modelo: "Hilux",
        placa: "ABC123",
      });
      vehiculoId = nuevoVehiculo.id;
      console.log("✅ Vehículo creado:", vehiculoId);
    } else {
      vehiculoId = vehiculos[0].id;
      console.log("🚗 Usando vehículo existente:", vehiculoId, vehiculos[0].placa);
    }

    // 3. Crear el viaje de prueba
    const viajeRepo = new FirebaseViajeRepository();
    
    const ahora = new Date();
    const inicioProgramado = new Date(ahora);
    inicioProgramado.setHours(ahora.getHours() + 1); // 1 hora desde ahora
    
    const finProgramado = new Date(ahora);
    finProgramado.setHours(ahora.getHours() + 5); // 5 horas desde ahora

    const nuevoViaje = await viajeRepo.create({
      driverid: userId,
      vehicleid: vehiculoId,
      route: {
        from: "Bogotá",
        to: "Medellín"
      },
      status: "programado",
      inicio_programado: Timestamp.fromDate(inicioProgramado),
      fin_programado: Timestamp.fromDate(finProgramado),
      inicio: null,
      fin: null,
    });

    console.log("✅ Viaje creado exitosamente!");
    console.log("📋 Detalles del viaje:", {
      id: nuevoViaje.id,
      ruta: `${nuevoViaje.route.from} → ${nuevoViaje.route.to}`,
      estado: nuevoViaje.status,
      inicio_programado: inicioProgramado.toLocaleString(),
      fin_programado: finProgramado.toLocaleString(),
    });

    return nuevoViaje;
  } catch (error) {
    console.error("❌ Error creando viaje de prueba:", error);
    throw error;
  }
}

// Función para ejecutar desde la consola del navegador
if (typeof window !== 'undefined') {
  (window as any).createTestViaje = createTestViaje;
  console.log("💡 Para crear un viaje de prueba, ejecuta: createTestViaje()");
}

