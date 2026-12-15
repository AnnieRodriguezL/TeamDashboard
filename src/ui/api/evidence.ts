import type { EvidenceResult, StoredImage } from "../../core/domain/evidence";
import { http } from "./http";

type Files = { files: StoredImage[] };
const DEFAULT_NAME = "captura.png";

function formWith(fields: Record<string, string>, files: readonly File[]): FormData {
  const form = new FormData();
  Object.entries(fields).forEach(([name, value]) => form.append(name, value));
  files.forEach((file) => form.append("files", file, file.name || DEFAULT_NAME));
  return form;
}

export const publishImages = async (workItemId: number, files: readonly File[]): Promise<EvidenceResult> =>
  (await http.post<EvidenceResult>("/azure/evidence", formWith({ workItemId: String(workItemId) }, files))).data;

export const listDayImages = async (date: string): Promise<StoredImage[]> =>
  (await http.get<Files>("/evidence", { params: { date } })).data.files;

export const addDayImages = async (date: string, files: readonly File[]): Promise<StoredImage[]> =>
  (await http.post<Files>("/evidence", formWith({ date }, files))).data.files;

export const removeDayImage = async (date: string, name: string): Promise<StoredImage[]> =>
  (await http.delete<Files>("/evidence", { params: { date, name } })).data.files;

export const dayImageUrl = (date: string, name: string): string => http.getUri({ url: "/evidence", params: { date, name } });
