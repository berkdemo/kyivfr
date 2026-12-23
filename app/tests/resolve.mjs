// Lets Node run the app's extensionless TypeScript imports.
import { registerHooks } from "node:module";
registerHooks({
  resolve: (specifier, context, next) =>
    next(/^\.{1,2}\/[^.]+$/.test(specifier) ? specifier + ".ts" : specifier, context),
});
