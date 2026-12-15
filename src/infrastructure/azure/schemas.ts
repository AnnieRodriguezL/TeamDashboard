import { z } from "zod";

/** Partes de las respuestas de Azure DevOps que usa la app. */
export const rawWorkItem = z.object({ id: z.number(), fields: z.record(z.string(), z.unknown()) });
export type RawWorkItem = z.infer<typeof rawWorkItem>;
export const rawWorkItems = z.object({ value: z.array(rawWorkItem) });

export const queryResult = z.object({
  workItems: z.array(z.object({ id: z.number() })).optional(),
  workItemRelations: z.array(z.object({ target: z.object({ id: z.number() }).nullish() })).optional(),
});

export const identity = z.object({ displayName: z.string().default(""), uniqueName: z.string().default("") });

export const iterations = z.object({
  value: z.array(z.object({
    name: z.string(),
    path: z.string(),
    attributes: z.object({ startDate: z.string().nullish(), finishDate: z.string().nullish() }).nullish(),
  })),
});

export const teamMembers = z.object({
  value: z.array(z.object({ identity: identity.extend({ isContainer: z.boolean().optional() }) })),
});

export const connectionData = z.object({
  authenticatedUser: z.object({
    providerDisplayName: z.string(),
    properties: z.object({ Account: z.object({ $value: z.string() }).optional() }).optional(),
  }),
});

export const rawPullRequest = z.object({
  pullRequestId: z.number(),
  title: z.string(),
  description: z.string().nullish(),
  repository: z.object({ id: z.string(), name: z.string(), project: z.object({ id: z.string() }) }),
});

export const pullRequestWorkItems = z.object({ value: z.array(z.object({ id: z.coerce.number() })) });

export const attachment = z.object({ url: z.string() });
