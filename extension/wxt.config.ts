import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "wxt";

export default defineConfig({
  vite: () => ({ plugins: [tailwindcss()] }),
  modules: ["@wxt-dev/module-react"],
  manifest: {
    name: "RuleLint",
    version: "0.3.0",
    icons: { 128: "rulelint.png" },
    description: "Search your guidelines and check the current page.",
    permissions: ["sidePanel", "activeTab", "scripting", "storage"],
    action: { default_icon: "rulelint.png", default_title: "Open RuleLint" },
    content_security_policy: {
      extension_pages:
        "script-src 'self'; object-src 'none'; connect-src http://127.0.0.1:8000",
    },
  },
});
