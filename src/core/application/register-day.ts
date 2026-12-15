import type { IsoDate } from "../domain/calendar-date";
import { errorMessage } from "../domain/errors";
import { dayEvidenceHeading } from "../domain/evidence";
import {
  assertComplete, type ReportLimits, type ReportReceipt, type ReportValidation, type TimeReport,
} from "../domain/time-report";
import type { EvidenceStore } from "../ports/evidence-store";
import type { TimeReporting } from "../ports/time-reporting";
import type { DailyTaskOutcome, DailyTasks } from "./daily-tasks";
import type { PublishEvidence } from "./publish-evidence";

export type Registration = ReportReceipt & {
  daily?: DailyTaskOutcome;
  /** Imágenes publicadas en la tarea diaria. */
  evidenceCount: number;
  /** Pasos posteriores que fallaron: las horas ya quedaron registradas. */
  warnings: string[];
};

/**
 * Registra las horas y después pone al día la tarea diaria en Azure.
 * Lo guardado en RIPOR no se puede deshacer: lo que falle después se informa, nunca se lanza.
 */
export class RegisterDay {
  constructor(
    private readonly reporting: TimeReporting,
    private readonly dailyTasks: DailyTasks,
    private readonly evidence: EvidenceStore,
    private readonly publishEvidence: PublishEvidence,
    private readonly limits: ReportLimits,
  ) {}

  /** Sin enlace de evidencia se valida con uno provisional: aquí no se crea nada. */
  async validate(report: TimeReport): Promise<ReportValidation> {
    assertComplete(report, this.limits);
    const evidenceUrl = report.evidenceUrl || (await this.dailyTasks.linkFor(report.date));
    return this.reporting.validate({ ...report, evidenceUrl });
  }

  async execute(report: TimeReport): Promise<Registration> {
    assertComplete(report, this.limits);
    if (!report.evidenceUrl) {
      // La tarea diaria es la evidencia: solo se crea si RIPOR va a aceptar el registro.
      const { accepted, problems } = await this.validate(report);
      if (!accepted) return { saved: false, problems, evidenceCount: 0, warnings: [] };
    }
    const daily = report.evidenceUrl ? undefined : await this.dailyTasks.ensure(report.date);
    const receipt = await this.reporting.register({ ...report, evidenceUrl: daily?.url ?? report.evidenceUrl });
    const registration: Registration = { ...receipt, evidenceCount: 0, warnings: [] };
    if (!receipt.saved) {
      if (daily?.created) registration.problems = [...receipt.problems, `La tarea diaria #${daily.created.id} ya quedó creada en Azure.`];
      return registration;
    }

    try {
      registration.daily = await this.dailyTasks.publish(report.date, report.description, daily?.created);
    } catch (error) {
      registration.warnings.push(
        `Registrado en RIPOR, pero no se pudo actualizar la tarea diaria en Azure: ${errorMessage(error)}`,
      );
    }
    try {
      registration.evidenceCount = await this.publishImages(report.date, registration.daily);
    } catch (error) {
      registration.warnings.push(`Las imágenes siguen guardadas en la app: ${errorMessage(error)}`);
    }
    return registration;
  }

  /** Las imágenes solo se borran de la app cuando ya están en Azure. */
  private async publishImages(date: IsoDate, daily?: DailyTaskOutcome): Promise<number> {
    const files = await this.evidence.readAll(date);
    if (!files.length) return 0;
    if (daily?.kind !== "published") throw new Error("no hay una tarea diaria donde publicarlas");
    const [result] = await this.publishEvidence.execute([{ id: daily.id, heading: dayEvidenceHeading(date) }], files);
    if (result.error) throw new Error(result.error);
    await this.evidence.clear(date);
    return files.length;
  }
}
