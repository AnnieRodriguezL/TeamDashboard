import { FlatCompat } from "@eslint/eslintrc";
import prettier from "eslint-config-prettier";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });

/** ESLint: reglas de Next/React/TypeScript. Las reglas de arquitectura y de estilo viven en tests/standards (ver CODING_STANDARDS.md). */
const config = [
  { ignores: [".next/**", "node_modules/**", "storybook-static/**", "next-env.d.ts", "scripts/**"] },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  prettier,
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      "no-console": ["warn", { allow: ["warn", "error"] }],
      "react-hooks/exhaustive-deps": "error",
      // App local: las vistas previas de imágenes son archivos del usuario (blob:), next/image no aplica.
      "@next/next/no-img-element": "off",
    },
  },
];

export default config;
