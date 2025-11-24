import { Timestamp } from "firebase/firestore";

// Categorías de factura
export type FacturaCategoria = "fuel" | "toll" | "meal" | "hotel" | "repair" | "other";

// Entidad para facturas
export interface Factura {
  id: string; // ID único de la factura
  categoria: FacturaCategoria; // Categoría de la factura
  createat: Timestamp; // Timestamp de creación
  updateat: Timestamp; // Timestamp de última actualización
  driverid: string; // ID del conductor que subió la factura
  vehicleid: string; // ID del vehículo
  viajeid: string; // ID del viaje
  fecha: Timestamp; // Fecha de la factura
  imagenid: string; // ID o ruta de la imagen en Storage (ej: IA/{vehicleid}/{viajeid}/{facturaId}.jpg)
  iva_porcentaje: number; // Porcentaje de IVA
  iva_valor: number; // Valor del IVA en COP
  total: number; // Monto total en COP
  nit: string; // NIT de la empresa de la factura
  razon: string; // Razón social de la empresa de la factura
}

// Filtros para búsqueda de facturas
export interface FacturaFilters {
  driverid?: string;
  vehicleid?: string;
  viajeid?: string;
  categoria?: FacturaCategoria[];
  fechaDesde?: Timestamp;
  fechaHasta?: Timestamp;
}

