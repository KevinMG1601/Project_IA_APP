import { collection, getDocs } from "firebase/firestore";
import { db } from "../app/config/firebase";

export async function checkDatabaseStructure() {
  try {
    console.log("=== VERIFICANDO ESTRUCTURA DE BASE DE DATOS ===");
    
    // Verificar sedes
    const sedesSnapshot = await getDocs(collection(db, "sedes"));
    console.log(`\n📁 SEDES (${sedesSnapshot.size} documentos):`);
    sedesSnapshot.forEach((doc) => {
      console.log(`  - ID: ${doc.id}`);
      console.log(`    Data:`, doc.data());
    });
    
    // Verificar zonas
    const zonasSnapshot = await getDocs(collection(db, "zonas"));
    console.log(`\n📁 ZONAS (${zonasSnapshot.size} documentos):`);
    zonasSnapshot.forEach((doc) => {
      console.log(`  - ID: ${doc.id}`);
      console.log(`    Data:`, doc.data());
    });
    
    // Verificar cargos
    const cargosSnapshot = await getDocs(collection(db, "cargos"));
    console.log(`\n📁 CARGOS (${cargosSnapshot.size} documentos):`);
    cargosSnapshot.forEach((doc) => {
      console.log(`  - ID: ${doc.id}`);
      console.log(`    Data:`, doc.data());
    });
    
    // Verificar usuarios
    const usuariosSnapshot = await getDocs(collection(db, "users"));
    console.log(`\n📁 USUARIOS (${usuariosSnapshot.size} documentos):`);
    usuariosSnapshot.forEach((doc) => {
      console.log(`  - ID: ${doc.id}`);
      console.log(`    Data:`, doc.data());
    });
    
    console.log("\n=== FIN DE VERIFICACIÓN ===");
    
    return {
      sedes: sedesSnapshot.size,
      zonas: zonasSnapshot.size,
      cargos: cargosSnapshot.size,
      usuarios: usuariosSnapshot.size
    };
  } catch (error) {
    console.error("Error verificando base de datos:", error);
    return null;
  }
}





