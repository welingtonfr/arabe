import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = process.env.ASSETS_DIR ?? path.resolve(root, "../assets");
const target = path.join(root, "public");
const folders = [
  { path: "natal-26/cartas", required: true },
  { path: "natal-26/paginas", required: true },
  { path: "assinaturas", required: false },
];

for (const folder of folders) {
  const from = path.join(source, folder.path);
  const to = path.join(target, folder.path);
  rmSync(to, { recursive: true, force: true });
  mkdirSync(path.dirname(to), { recursive: true });
  if (existsSync(from)) {
    cpSync(from, to, { recursive: true });
  } else if (folder.required) {
    console.error(`pasta de assets não encontrada: ${from} (defina ASSETS_DIR)`);
    process.exit(1);
  } else {
    mkdirSync(to, { recursive: true });
  }
}

console.log(`assets sincronizados de ${source}`);
