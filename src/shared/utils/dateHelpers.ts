/**
 * Utilidades para manejo de fechas y horas como strings
 */

/**
 * Convierte una fecha string "dd/mm/yyyy" a formato legible
 * @param fechaString - Fecha en formato "dd/mm/yyyy"
 * @returns Fecha en formato legible "15 de octubre de 2025"
 */
export function formatDateString(fechaString: string): string {
  try {
    const [day, month, year] = fechaString.split('/');
    const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
    
    return date.toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  } catch (error) {
    return fechaString; // Si hay error, devolver el string original
  }
}

/**
 * Convierte una hora string "HH:mm" a formato 12 horas
 * @param horaString - Hora en formato "HH:mm"
 * @returns Hora en formato "9:00 AM" o "6:30 PM"
 */
export function formatTimeString(horaString: string): string {
  try {
    const [hours, minutes] = horaString.split(':');
    const hour = parseInt(hours);
    const minute = parseInt(minutes);
    
    const date = new Date();
    date.setHours(hour, minute);
    
    return date.toLocaleTimeString('es-ES', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  } catch (error) {
    return horaString; // Si hay error, devolver el string original
  }
}

/**
 * Obtiene la fecha actual en formato "dd/mm/yyyy"
 * @returns Fecha actual como string
 */
export function getCurrentDateString(): string {
  return new Date().toLocaleDateString('es-ES');
}

/**
 * Obtiene la hora actual en formato "HH:mm"
 * @returns Hora actual como string
 */
export function getCurrentTimeString(): string {
  return new Date().toLocaleTimeString('es-ES', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });
}

/**
 * Convierte un timestamp a fecha string
 * @param timestamp - Timestamp en milisegundos
 * @returns Fecha en formato "dd/mm/yyyy"
 */
export function timestampToDateString(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString('es-ES');
}

/**
 * Convierte un timestamp a hora string
 * @param timestamp - Timestamp en milisegundos
 * @returns Hora en formato "HH:mm"
 */
export function timestampToTimeString(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString('es-ES', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });
}

/**
 * Compara dos fechas string
 * @param fecha1 - Primera fecha "dd/mm/yyyy"
 * @param fecha2 - Segunda fecha "dd/mm/yyyy"
 * @returns -1 si fecha1 < fecha2, 0 si son iguales, 1 si fecha1 > fecha2
 */
export function compareDateStrings(fecha1: string, fecha2: string): number {
  try {
    const [day1, month1, year1] = fecha1.split('/');
    const [day2, month2, year2] = fecha2.split('/');
    
    const date1 = new Date(parseInt(year1), parseInt(month1) - 1, parseInt(day1));
    const date2 = new Date(parseInt(year2), parseInt(month2) - 1, parseInt(day2));
    
    return date1.getTime() - date2.getTime();
  } catch (error) {
    return 0;
  }
}

/**
 * Verifica si una fecha string es hoy
 * @param fechaString - Fecha en formato "dd/mm/yyyy"
 * @returns true si la fecha es hoy
 */
export function isToday(fechaString: string): boolean {
  const today = getCurrentDateString();
  return fechaString === today;
}

/**
 * Verifica si una fecha string es anterior a hoy
 * @param fechaString - Fecha en formato "dd/mm/yyyy"
 * @returns true si la fecha es anterior a hoy
 */
export function isPastDate(fechaString: string): boolean {
  return compareDateStrings(fechaString, getCurrentDateString()) < 0;
}

/**
 * Verifica si una fecha string es posterior a hoy
 * @param fechaString - Fecha en formato "dd/mm/yyyy"
 * @returns true si la fecha es posterior a hoy
 */
export function isFutureDate(fechaString: string): boolean {
  return compareDateStrings(fechaString, getCurrentDateString()) > 0;
}
