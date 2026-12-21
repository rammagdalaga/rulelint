import { expect, test } from "vitest";
import config from "../wxt.config";
test("request temporary access without persistent site permissions", () => {
  expect(config.manifest).toMatchObject({
    name: "RuleLint",
    permissions: ["sidePanel", "activeTab", "scripting", "storage"],
  });
  expect(config.manifest).not.toHaveProperty("host_permissions");
});
