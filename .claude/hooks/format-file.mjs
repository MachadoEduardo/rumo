import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const filePath = JSON.parse(readFileSync(0, "utf8")).tool_input?.file_path;

const run = (command, args, cwd) => {
  const result = spawnSync(command, args, { cwd, encoding: "utf8" });
  if (result.status !== 0) {
    // Exit code 2 sends the message back to Claude; the edit itself is kept.
    console.error(`Formatação falhou em ${filePath}:\n${result.stderr || result.error}`);
    process.exit(2);
  }
};

if (filePath && existsSync(filePath)) {
  const [area] = relative(root, resolve(filePath)).split(sep);
  const cwd = join(root, area);

  if (area === "api" && /\.pyi?$/.test(filePath) && existsSync(join(cwd, ".venv"))) {
    run("uv", ["run", "--no-sync", "--quiet", "ruff", "format", "--force-exclude", filePath], cwd);
  }

  const prettier = join(cwd, "node_modules", "prettier", "bin", "prettier.cjs");
  if (area === "web" && existsSync(prettier)) {
    run(process.execPath, [prettier, "--write", "--ignore-unknown", filePath], cwd);
  }
}
