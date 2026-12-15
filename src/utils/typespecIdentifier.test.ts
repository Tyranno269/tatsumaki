import { toTspIdentifier } from "./typespecIdentifier.js";

describe("toTspIdentifier", () => {
  test.each([
    ["name", "name"],
    ["created_at", "created_at"],
    ["model", "`model`"],
    ["enum", "`enum`"],
    ["package", "`package`"],
    ["2fa_enabled", "`2fa_enabled`"],
    ["in-depth", "`in-depth`"],
  ])("%s -> %s", (input, expected) => {
    expect(toTspIdentifier(input)).toBe(expected);
  });
});
