import { expect, test } from "vitest";
import config from "../wxt.config";
test("request only side panel access", () => {
  expect(config.manifest).toMatchObject({
    name: "RuleLint",
    permissions: ["sidePanel"],
  });
  expect(config.manifest).not.toHaveProperty("host_permissions");
});
