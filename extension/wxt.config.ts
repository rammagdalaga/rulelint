import { defineConfig } from "wxt";

export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  manifest: {
    name: "RuleLint",
    version: "0.1.1",
    description: "Search the robotics annotation guide offline.",
    permissions: ["sidePanel"],
    action: { default_title: "Open RuleLint" },
    content_security_policy: {
      extension_pages:
        "script-src 'self'; object-src 'none'; connect-src 'none'",
    },
  },
});
