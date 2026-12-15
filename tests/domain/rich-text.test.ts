import { describe, expect, it } from "vitest";
import { htmlToLines, textToLinkedHtml } from "../../src/core/domain/rich-text";
import { urlOf } from "../support/fixtures";

const convert = (text: string, previous = "") => textToLinkedHtml(text, previous, urlOf);

describe("texto → HTML con enlaces", () => {
  it("conserva cada línea, incluso las vacías y la sangría", () =>
    expect(convert("uno\n\n  dos")).toBe("<div>uno</div><div><br></div><div>&nbsp;&nbsp;dos</div>"));
  it("enlaza bugs y tareas", () =>
    expect(convert("Bug 34 y #56")).toBe(`<div><a href="${urlOf(34)}">Bug 34</a> y <a href="${urlOf(56)}">#56</a></div>`));
  it("enlaza URLs sin la puntuación final", () =>
    expect(convert("ver https://a.co/x.")).toBe('<div>ver <a href="https://a.co/x">https://a.co/x</a>.</div>'));
  it("solo enlaza un PR si ya conoce su dirección", () => {
    expect(convert("PR 12")).toBe("<div>PR 12</div>");
    expect(convert("PR 12", '<a href="https://a.co/pr/12">PR 12</a>')).toBe('<div><a href="https://a.co/pr/12">PR 12</a></div>');
  });
  it("escapa el HTML escrito por el usuario", () => expect(convert("<img onerror=x>")).toBe("<div>&lt;img onerror=x&gt;</div>"));
});

it("HTML → líneas de texto", () =>
  expect(htmlToLines("<div>uno&nbsp;&amp; dos<br>tres</div><ul><li>cuatro</li></ul>")).toEqual(["uno & dos", "tres", "- cuatro"]));
