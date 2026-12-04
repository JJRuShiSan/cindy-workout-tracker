import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";

const __dirname = dirname(fileURLToPath(import.meta.url));
const compat = new FlatCompat({ baseDirectory: __dirname });

const backendOnly = {
  patterns: [
    {
      group: ["@/services", "@/services/*", "@/db", "@/db/*"],
      message:
        "UI code reaches the backend only through src/hooks -> src/lib/api/client.ts -> /api routes.",
    },
    {
      group: ["@/lib/supabase/proxy"],
      message: "The proxy client is for middleware only.",
    },
  ],
};

const config = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    ignores: ["node_modules/**", ".next/**", "public/**", "db/migrations/**", "next-env.d.ts"],
  },
  {
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
    },
  },
  {
    // Pages, layouts, components, hooks and stores never touch services or the DB.
    files: [
      "src/app/**/*.{ts,tsx}",
      "src/components/**/*.{ts,tsx}",
      "src/hooks/**/*.{ts,tsx}",
      "src/stores/**/*.{ts,tsx}",
    ],
    ignores: ["src/app/api/**", "src/app/(auth)/actions.ts"],
    rules: { "no-restricted-imports": ["error", backendOnly] },
  },
];

export default config;
