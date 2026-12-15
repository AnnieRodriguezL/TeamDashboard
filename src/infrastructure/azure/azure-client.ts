import type { AxiosInstance, AxiosRequestConfig } from "axios";
import type { z } from "zod";
import type { WorkItemUrl } from "../../core/domain/work-item";
import type { AppConfig } from "../config/config";
import { ExternalService } from "../http/external-service";

const UNAUTHORIZED = 401;

type Request = Omit<AxiosRequestConfig, "params"> & { params?: Record<string, string | number | undefined> };

/** Única puerta a la API REST de Azure DevOps: autenticación, versión y direcciones. */
export class AzureClient {
  private readonly service: ExternalService;

  constructor(http: AxiosInstance, readonly config: AppConfig["azure"]) {
    this.service = new ExternalService("Azure DevOps", http, (status, body) => this.explain(status, body));
  }

  get organizationUrl(): string {
    return `${this.config.baseUrl}/${encodeURIComponent(this.config.account().organization)}`;
  }

  get projectUrl(): string {
    return `${this.organizationUrl}/${encodeURIComponent(this.config.account().project)}`;
  }

  readonly workItemUrl: WorkItemUrl = (id) => `${this.projectUrl}/_workitems/edit/${id}`;

  request<Output>(request: Request, schema: z.ZodType<Output>): Promise<Output> {
    return this.service.request({
      ...request,
      params: { "api-version": this.config.apiVersion, ...request.params },
      auth: { username: "", password: this.config.account().token },
    }, schema);
  }

  private explain(status: number, body: string): string | undefined {
    if (body.includes("TeamNotFoundException"))
      return `El equipo AZDO_TEAM="${this.config.team()}" ya no existe en Azure (lo borraron o le cambiaron el nombre). ` +
        "Busca el nombre actual en Project settings → Teams y ponlo (o su id) en AZDO_TEAM del .env; luego reinicia la app.";
    if (status === UNAUTHORIZED)
      return "Azure DevOps no aceptó el token. Revisa que AZDO_PAT esté vigente y tenga los permisos " +
        "Work Items: Read & Write y Code: Read.";
    return undefined;
  }
}
