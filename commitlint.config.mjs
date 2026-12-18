/** Áreas permitidas en el commit: tipo(área): descripción en inglés. Deben coincidir con CODING_STANDARDS.md. */
export const COMMIT_AREAS = ["ui", "core", "infra", "api", "config", "deps", "docs", "test", "design", "ci"];

const config = {
  extends: ["@commitlint/config-conventional"],
  rules: {
    // Nivel 1: advierten sin bloquear el commit
    "scope-empty": [1, "never"],
    "scope-enum": [1, "always", COMMIT_AREAS],
  },
};

export default config;
