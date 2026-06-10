import { describe, expect, it } from "vitest";
import { formatBytes, formatTime } from "./utils";

describe("display formatting", () => {
  it("formats timeline timecodes", () => {
    expect(formatTime(65.5)).toBe("01:05:15");
  });

  it("formats media sizes", () => {
    expect(formatBytes(2 * 1024 * 1024)).toBe("2.0 MB");
  });
});
