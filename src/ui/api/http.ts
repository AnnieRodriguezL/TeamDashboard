import axios from "axios";

/** Cliente de la API de la app. Los errores llegan como Error con el mensaje que envió el servidor. */
export const http = axios.create({ baseURL: "/api" });

function serverMessage(error: unknown): string {
  if (!axios.isAxiosError<{ error?: string }>(error)) return String(error);
  return error.response?.data?.error ?? `No se pudo conectar con la app: ${error.message}`;
}

http.interceptors.response.use(undefined, (error: unknown) => Promise.reject(new Error(serverMessage(error))));
