import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const PACKAGE_DIR = dirname(dirname(fileURLToPath(import.meta.url)));
export const TEMPLATES = join(PACKAGE_DIR, "templates");
export const SELF = JSON.parse(readFileSync(join(PACKAGE_DIR, "package.json"), "utf8"));
