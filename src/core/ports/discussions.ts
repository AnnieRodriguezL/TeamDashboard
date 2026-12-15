import type { ImageFile, UploadedImage } from "../domain/evidence";

export interface Discussions {
  upload(file: ImageFile): Promise<UploadedImage>;
  comment(workItemId: number, html: string): Promise<void>;
}
