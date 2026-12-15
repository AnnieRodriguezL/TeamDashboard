import { errorMessage } from "../domain/errors";
import {
  assertImages, evidenceComment, type EvidenceResult, type EvidenceTarget, type ImageFile, type UploadedImage,
} from "../domain/evidence";
import type { WorkItemUrl } from "../domain/work-item";
import type { Discussions } from "../ports/discussions";

/** Sube las imágenes una sola vez y las comenta en la Discusión de cada work item. */
export class PublishEvidence {
  constructor(
    private readonly discussions: Discussions,
    private readonly urlOf: WorkItemUrl,
    private readonly maxFileMb: number,
  ) {}

  async execute(targets: readonly EvidenceTarget[], files: readonly ImageFile[]): Promise<EvidenceResult[]> {
    assertImages(files, this.maxFileMb);
    const images: UploadedImage[] = [];
    for (const file of files) images.push(await this.discussions.upload(file));

    const results: EvidenceResult[] = [];
    for (const { id, heading } of targets) {
      const result = { id, url: this.urlOf(id) };
      try {
        await this.discussions.comment(id, evidenceComment(heading, images));
        results.push(result);
      } catch (error) {
        results.push({ ...result, error: errorMessage(error) });
      }
    }
    return results;
  }
}
