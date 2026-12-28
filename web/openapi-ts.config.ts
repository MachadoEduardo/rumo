import { defineConfig } from "@hey-api/openapi-ts";

export default defineConfig({
  input: "../api/openapi.json",
  output: { path: "src/shared/api", postProcess: ["prettier"] },
  // Only the schemas: the requests are written by hand, on top of the shared API client.
  parser: { filters: { operations: { exclude: ["/.*/"] }, orphans: true } },
  plugins: [{ name: "@hey-api/typescript", comments: false }],
});
