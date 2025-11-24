import { type Factura, type FacturaFilters, db } from "../../../index";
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
  Timestamp,
  serverTimestamp,
  setDoc
} from "firebase/firestore";

export class FirebaseFacturaRepository {
  // Método auxiliar para asegurar que el documento IA/app existe
  private async ensureAppDocumentExists(): Promise<void> {
    const appDocRef = doc(db, "IA", "app");
    const appDocSnap = await getDoc(appDocRef);
    
    if (!appDocSnap.exists()) {
      await setDoc(appDocRef, {
        created: serverTimestamp(),
        updated: serverTimestamp()
      });
    }
  }

  // Referencia base a la colección de facturas (estructura anidada IA/app/facturas)
  private async getFacturasCollection() {
    await this.ensureAppDocumentExists();
    const appDocRef = doc(db, "IA", "app");
    return collection(appDocRef, "facturas");
  }

  async create(facturaData: Omit<Factura, "id" | "createat" | "updateat">): Promise<Factura> {
    const firestoreData = {
      ...facturaData,
      createat: serverTimestamp(),
      updateat: serverTimestamp(),
    };

    const facturasCol = await this.getFacturasCollection();
    const docRef = await addDoc(facturasCol, firestoreData);

    return {
      ...facturaData,
      id: docRef.id,
      createat: Timestamp.now(),
      updateat: Timestamp.now(),
    };
  }

  async getById(id: string): Promise<Factura | null> {
    const facturasCol = await this.getFacturasCollection();
    const docRef = doc(facturasCol, id);
    const docSnap = await getDoc(docRef);

    if (!docSnap.exists()) {
      return null;
    }

    return this.mapFirestoreToFactura(docSnap.id, docSnap.data());
  }

  async getByViaje(viajeId: string, driverId?: string): Promise<Factura[]> {
    const facturasCol = await this.getFacturasCollection();
    let q = query(
      facturasCol,
      where("viajeid", "==", viajeId),
      orderBy("createat", "desc")
    );

    if (driverId) {
      q = query(q, where("driverid", "==", driverId));
    }

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => 
      this.mapFirestoreToFactura(doc.id, doc.data())
    );
  }

  async getByDriver(driverId: string): Promise<Factura[]> {
    const facturasCol = await this.getFacturasCollection();
    const q = query(
      facturasCol,
      where("driverid", "==", driverId),
      orderBy("createat", "desc")
    );

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => 
      this.mapFirestoreToFactura(doc.id, doc.data())
    );
  }

  async getByVehicle(vehicleId: string): Promise<Factura[]> {
    const facturasCol = await this.getFacturasCollection();
    const q = query(
      facturasCol,
      where("vehicleid", "==", vehicleId),
      orderBy("createat", "desc")
    );

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => 
      this.mapFirestoreToFactura(doc.id, doc.data())
    );
  }

  async update(id: string, updates: Partial<Factura>): Promise<Factura> {
    const facturasCol = await this.getFacturasCollection();
    const docRef = doc(facturasCol, id);
    
    const updateData: any = {
      updateat: serverTimestamp(),
    };

    if (updates.categoria !== undefined) updateData.categoria = updates.categoria;
    if (updates.fecha !== undefined) updateData.fecha = updates.fecha;
    if (updates.imagenid !== undefined) updateData.imagenid = updates.imagenid;
    if (updates.iva_porcentaje !== undefined) updateData.iva_porcentaje = updates.iva_porcentaje;
    if (updates.iva_valor !== undefined) updateData.iva_valor = updates.iva_valor;
    if (updates.total !== undefined) updateData.total = updates.total;
    if (updates.nit !== undefined) updateData.nit = updates.nit;
    if (updates.razon !== undefined) updateData.razon = updates.razon;
    if (updates.driverid !== undefined) updateData.driverid = updates.driverid;
    if (updates.vehicleid !== undefined) updateData.vehicleid = updates.vehicleid;
    if (updates.viajeid !== undefined) updateData.viajeid = updates.viajeid;

    await updateDoc(docRef, updateData);

    const updatedDoc = await getDoc(docRef);
    return this.mapFirestoreToFactura(updatedDoc.id, updatedDoc.data());
  }

  async delete(id: string): Promise<void> {
    const facturasCol = await this.getFacturasCollection();
    const docRef = doc(facturasCol, id);
    await deleteDoc(docRef);
  }

  private mapFirestoreToFactura(id: string, data: any): Factura {
    return {
      id,
      categoria: data.categoria || "other",
      createat: data.createat || Timestamp.now(),
      updateat: data.updateat || Timestamp.now(),
      driverid: data.driverid || "",
      vehicleid: data.vehicleid || "",
      viajeid: data.viajeid || "",
      fecha: data.fecha || Timestamp.now(),
      imagenid: data.imagenid || "",
      iva_porcentaje: data.iva_porcentaje || 0,
      iva_valor: data.iva_valor || 0,
      total: data.total || 0,
      nit: data.nit || "",
      razon: data.razon || "",
    };
  }
}

