import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "nqi",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-31",
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      DATABASE_URL: bindings.secret(),
      AUTH_SECRET: bindings.secret(),
      AUTH_TRUST_HOST: bindings.secret(),
      ADMIN_EMAIL: bindings.secret(),
      ADMIN_PASSWORD: bindings.secret(),
      WHATSAPP_ACCESS_TOKEN: bindings.secret(),
      WHATSAPP_PHONE_NUMBER_ID: bindings.secret(),
      WHATSAPP_BUSINESS_ACCOUNT_ID: bindings.secret(),
      WHATSAPP_API_VERSION: bindings.secret(),
      WHATSAPP_VERIFY_TOKEN: bindings.secret(),
    },
  }),
});