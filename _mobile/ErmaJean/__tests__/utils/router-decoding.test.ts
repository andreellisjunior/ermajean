const decode = require("decode-uri-component");
describe("mobile URL decoding", () => {
  it("preserves unicode and recovery query fields", () => {
    expect(
      Object.fromEntries(new URLSearchParams("name=caf%C3%A9&code=abc-123")),
    ).toEqual({
      name: "café",
      code: "abc-123",
    });
  });
  it("handles long malformed percent input without recursive explosion", () => {
    const value = "%FF".repeat(10000);
    expect(decode(value)).toBe(value);
  });
});
