export class CacheService {
  private static readonly EMP_KEY = 'empleados';
  private static readonly SEDES_KEY = 'sedes';
  private static readonly ZONAS_KEY = 'zonas';
  private static readonly CARGOS_KEY = 'cargos';

  static guardarEnCache(key: string, data: any): void {
    try {
      sessionStorage.setItem(key, JSON.stringify(data));
    } catch (error) {
      console.error('Error guardando en cache:', error);
    }
  }

  static obtenerDeCache<T>(key: string): T | null {
    try {
      const data = sessionStorage.getItem(key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('Error obteniendo del cache:', error);
      return null;
    }
  }

  static eliminarDelCache(key: string): void {
    try {
      sessionStorage.removeItem(key);
    } catch (error) {
      console.error('Error eliminando del cache:', error);
    }
  }

  // Métodos específicos para empleados
  static guardarEmpleadosCache(data: any[]): void {
    this.guardarEnCache(this.EMP_KEY, data);
  }

  static obtenerEmpleadosCache(): any[] {
    return this.obtenerDeCache<any[]>(this.EMP_KEY) || [];
  }

  static eliminarEmpleadoCache(id: string): void {
    const empleados = this.obtenerEmpleadosCache().filter(emp => emp.uid !== id);
    this.guardarEmpleadosCache(empleados);
  }

  // Métodos específicos para metadatos
  static guardarSedesCache(data: any[]): void {
    this.guardarEnCache(this.SEDES_KEY, data);
  }

  static obtenerSedesCache(): any[] {
    return this.obtenerDeCache<any[]>(this.SEDES_KEY) || [];
  }

  static guardarZonasCache(data: any): void {
    this.guardarEnCache(this.ZONAS_KEY, data);
  }

  static obtenerZonasCache(): any {
    return this.obtenerDeCache<any>(this.ZONAS_KEY) || {};
  }

  static guardarCargosCache(data: any): void {
    this.guardarEnCache(this.CARGOS_KEY, data);
  }

  static obtenerCargosCache(): any {
    return this.obtenerDeCache<any>(this.CARGOS_KEY) || {};
  }
}

// Funciones de compatibilidad con el código anterior
export const guardarEnCache = CacheService.guardarEnCache;
export const obtenerDeCache = CacheService.obtenerDeCache;
export const guardarEmpleadosCache = CacheService.guardarEmpleadosCache;
export const obtenerEmpleadosCache = CacheService.obtenerEmpleadosCache;
export const eliminarEmpleadoCache = CacheService.eliminarEmpleadoCache;





