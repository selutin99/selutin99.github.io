import { fileURLToPath } from "node:url";
import { join } from "node:path";

export const root = fileURLToPath(new URL("../", import.meta.url));
export const src = join(root, "src");
export const publicDir = join(root, "public");
export const dist = join(root, "dist");
