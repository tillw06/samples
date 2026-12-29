/** Von esbuild als Data-URL eingebettet (scripts/build-server.mjs). */
declare module "*.ttf" {
  const dataUrl: string;
  export default dataUrl;
}
