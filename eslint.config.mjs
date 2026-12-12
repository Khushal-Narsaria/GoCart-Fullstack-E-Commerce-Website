import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });

const config = [
    { ignores: ["node_modules/**", ".next/**", "out/**", "playwright-report/**", "test-results/**", "next-env.d.ts"] },
    ...compat.extends("next/core-web-vitals", "next/typescript"),
    {
        rules: {
            // Product images are user uploads (data URLs) or static files on GitHub Pages; next/image optimisation is off.
            "@next/next/no-img-element": "off",
            "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
        },
    },
];

export default config;
