import { watch } from "chokidar";
import { buildSite } from "./build-site";
import { publicDir, src } from "./paths";
import { serve } from "./serve";

buildSite();
serve(Number(process.env.PORT ?? 5173));

let pending: NodeJS.Timeout;
watch([src, publicDir], { ignoreInitial: true }).on("all", () => {
  clearTimeout(pending);
  pending = setTimeout(() => {
    try {
      buildSite();
    } catch (error) {
      console.error(error);
    }
  }, 100);
});
