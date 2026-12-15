import { greeting } from "./greeting";

/** Mensaje de Google Chat que avisa al equipo de los bugs o HUs que cambian de manos. */
export type NotifiedItem = { id: number; url: string; title: string };
export type ItemKind = "Bug" | "HU";
export type Recipient = { id: string; name: string } | string;

const NOUNS: Record<ItemKind, { one: string; many: string }> = {
  Bug: { one: "el siguiente bug", many: "los siguientes bugs" },
  HU: { one: "la siguiente HU", many: "las siguientes HUs" },
};

/** Una persona del directorio se menciona de verdad (<users/ID>); un nombre escrito a mano queda como texto. */
function mention(recipient: Recipient): string {
  if (typeof recipient !== "string") return ` a <users/${recipient.id}>`;
  const name = recipient.trim().replace(/^@/, "");
  return name ? ` a @${name}` : "";
}

export function notificationText(
  { kind, items, action, recipient, hour }:
  { kind: ItemKind; items: readonly NotifiedItem[]; action: string; recipient: Recipient; hour: number },
): string {
  const noun = NOUNS[kind][items.length > 1 ? "many" : "one"];
  return [
    `${greeting(hour)}, ${action} ${noun}${mention(recipient)}`, "", "",
    // <url|texto> es un enlace en Google Chat
    ...items.map((item) => `<${item.url}|${kind} ${item.id}>: ${item.title}`), "", "",
    "Gracias",
  ].join("\n");
}
