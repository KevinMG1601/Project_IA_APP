import { toast } from 'react-toastify';

export class MessageService {
  static mostrarError(message: string) {
    toast.error(message, {
      position: "top-right",
      autoClose: 5000,
      hideProgressBar: false,
      closeOnClick: true,
      pauseOnHover: true,
      draggable: true,
    });
  }

  static mostrarConfirmacion(message: string) {
    toast.success(message, {
      position: "top-right",
      autoClose: 3000,
      hideProgressBar: false,
      closeOnClick: true,
      pauseOnHover: true,
      draggable: true,
    });
  }

  static mostrarInfo(message: string) {
    toast.info(message, {
      position: "top-right",
      autoClose: 3000,
      hideProgressBar: false,
      closeOnClick: true,
      pauseOnHover: true,
      draggable: true,
    });
  }

  static mostrarAdvertencia(message: string) {
    toast.warning(message, {
      position: "top-right",
      autoClose: 4000,
      hideProgressBar: false,
      closeOnClick: true,
      pauseOnHover: true,
      draggable: true,
    });
  }
}

// Funciones de compatibilidad con el código anterior
export const mostrarError = MessageService.mostrarError;
export const mostrarConfirmacion = MessageService.mostrarConfirmacion;
export const mostrarInfo = MessageService.mostrarInfo;
export const mostrarAdvertencia = MessageService.mostrarAdvertencia;





