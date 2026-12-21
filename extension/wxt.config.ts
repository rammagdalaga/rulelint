import { defineConfig } from "wxt";

export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  manifest: {
    name: "RuleLint",
    version: "0.2.0",
    description: "Search your guidelines and check the current page.",
    permissions: ["sidePanel", "activeTab", "scripting", "storage"],
    action: { default_title: "Open RuleLint" },
    content_security_policy: {
      extension_pages:
        "script-src 'self'; object-src 'none'; connect-src http://127.0.0.1:8000",
    },
  },
});
