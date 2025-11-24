import { collection, addDoc, doc, setDoc, getDocs } from "firebase/firestore";
import { db } from "../app/config/firebase";

// Datos de ejemplo para inicializar las colecciones
const exampleSedes = [
  {
    nombre: "Sede Norte",
    direccion: "Av. Norte 123, Ciudad",
    telefono: "+1234567890",
    email: "norte@empresa.com",
    activa: true,
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  {
    nombre: "Sede Sur",
    direccion: "Av. Sur 456, Ciudad",
    telefono: "+1234567891",
    email: "sur@empresa.com",
    activa: true,
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  {
    nombre: "Sede Centro",
    direccion: "Av. Centro 789, Ciudad",
    telefono: "+1234567892",
    email: "centro@empresa.com",
    activa: true,
    createdAt: Date.now(),
    updatedAt: Date.now()
  }
];

const exampleZonas = [
  // Zonas para Sede Norte
  {
    sedeId: "", // Se llenará dinámicamente
    nombre: "Cocina Norte",
    descripcion: "Área de cocina de la sede norte",
    capacidad: 10,
    activa: true,
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  {
    sedeId: "",
    nombre: "Mesas Norte",
    descripcion: "Área de mesas de la sede norte",
    capacidad: 50,
    activa: true,
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  {
    sedeId: "",
    nombre: "Bar Norte",
    descripcion: "Bar de la sede norte",
    capacidad: 20,
    activa: true,
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  // Zonas para Sede Sur
  {
    sedeId: "",
    nombre: "Cocina Sur",
    descripcion: "Área de cocina de la sede sur",
    capacidad: 12,
    activa: true,
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  {
    sedeId: "",
    nombre: "Mesas Sur",
    descripcion: "Área de mesas de la sede sur",
    capacidad: 60,
    activa: true,
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  // Zonas para Sede Centro
  {
    sedeId: "",
    nombre: "Cocina Centro",
    descripcion: "Área de cocina de la sede centro",
    capacidad: 15,
    activa: true,
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  {
    sedeId: "",
    nombre: "Mesas Centro",
    descripcion: "Área de mesas de la sede centro",
    capacidad: 80,
    activa: true,
    createdAt: Date.now(),
    updatedAt: Date.now()
  }
];

const exampleCargos = [
  // Cargos para Cocina
  {
    sedeId: "",
    zonaId: "",
    nombre: "Chef",
    descripcion: "Chef principal",
    salario: 50000,
    activo: true,
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  {
    sedeId: "",
    zonaId: "",
    nombre: "Cocinero",
    descripcion: "Cocinero general",
    salario: 35000,
    activo: true,
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  {
    sedeId: "",
    zonaId: "",
    nombre: "Ayudante de Cocina",
    descripcion: "Ayudante en la cocina",
    salario: 25000,
    activo: true,
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  // Cargos para Mesas
  {
    sedeId: "",
    zonaId: "",
    nombre: "Mesero",
    descripcion: "Atención al cliente en mesas",
    salario: 30000,
    activo: true,
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  {
    sedeId: "",
    zonaId: "",
    nombre: "Capitán de Meseros",
    descripcion: "Supervisor de meseros",
    salario: 40000,
    activo: true,
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  // Cargos para Bar
  {
    sedeId: "",
    zonaId: "",
    nombre: "Bartender",
    descripcion: "Preparación de bebidas",
    salario: 32000,
    activo: true,
    createdAt: Date.now(),
    updatedAt: Date.now()
  },
  {
    sedeId: "",
    zonaId: "",
    nombre: "Barback",
    descripcion: "Ayudante del bar",
    salario: 28000,
    activo: true,
    createdAt: Date.now(),
    updatedAt: Date.now()
  }
];

export async function initializeMetadata() {
  try {
    console.log("Inicializando metadatos...");

    // 1. Crear sedes
    const sedeIds: string[] = [];
    for (const sede of exampleSedes) {
      const docRef = await addDoc(collection(db, "sedes"), sede);
      sedeIds.push(docRef.id);
      console.log(`Sede creada: ${sede.nombre} (ID: ${docRef.id})`);
    }

    // 2. Crear zonas
    const zonaIds: string[] = [];
    let zonaIndex = 0;
    
    for (let i = 0; i < sedeIds.length; i++) {
      const sedeId = sedeIds[i];
      
      // Asignar zonas por sede
      const zonasPorSede = i === 0 ? 3 : i === 1 ? 2 : 2; // Norte: 3, Sur: 2, Centro: 2
      
      for (let j = 0; j < zonasPorSede; j++) {
        const zona = exampleZonas[zonaIndex];
        zona.sedeId = sedeId;
        
        const docRef = await addDoc(collection(db, "zonas"), zona);
        zonaIds.push(docRef.id);
        console.log(`Zona creada: ${zona.nombre} (ID: ${docRef.id}) para sede ${sedeId}`);
        zonaIndex++;
      }
    }

    // 3. Crear cargos
    let cargoIndex = 0;
    
    for (const zonaId of zonaIds) {
      // Obtener la zona para determinar qué cargos asignar
      const zonaIndex = zonaIds.indexOf(zonaId);
      const zona = exampleZonas[zonaIndex];
      const sedeId = zona.sedeId;
      
      // Asignar cargos según el tipo de zona
      let cargosParaZona: any[] = [];
      
      if (zona.nombre.includes("Cocina")) {
        cargosParaZona = exampleCargos.slice(0, 3); // Chef, Cocinero, Ayudante
      } else if (zona.nombre.includes("Mesas")) {
        cargosParaZona = exampleCargos.slice(3, 5); // Mesero, Capitán
      } else if (zona.nombre.includes("Bar")) {
        cargosParaZona = exampleCargos.slice(5, 7); // Bartender, Barback
      }
      
      for (const cargo of cargosParaZona) {
        const cargoData = {
          ...cargo,
          sedeId,
          zonaId
        };
        
        const docRef = await addDoc(collection(db, "cargos"), cargoData);
        console.log(`Cargo creado: ${cargo.nombre} (ID: ${docRef.id}) para zona ${zonaId}`);
      }
    }

    console.log("Metadatos inicializados correctamente");
    return true;
  } catch (error) {
    console.error("Error inicializando metadatos:", error);
    return false;
  }
}

// Función para verificar si ya existen metadatos
export async function checkMetadataExists(): Promise<boolean> {
  try {
    const sedesSnapshot = await getDocs(collection(db, "sedes"));
    return sedesSnapshot.size > 0;
  } catch (error) {
    console.error("Error verificando metadatos:", error);
    return false;
  }
}
