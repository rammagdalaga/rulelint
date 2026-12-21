import { expect, test } from "vitest";
import config from "../wxt.config";

test("the initial manifest requests no page access", () => {
  expect(config.manifest).toMatchObject({ name: "RuleLint" });
  expect(config.manifest).not.toHaveProperty("host_permissions");
  expect(config.manifest).not.toHaveProperty("permissions");
});
