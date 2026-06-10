import { describe, expect, it } from "vitest";
import {
  createEmptyProject,
  getProjectDuration,
  pixelsToSeconds,
  secondsToPixels,
} from "./index";

describe("timeline utilities", () => {
  it("converts seconds and pixels symmetrically", () => {
    expect(pixelsToSeconds(secondsToPixels(3.5, 1.25), 1.25)).toBeCloseTo(3.5);
  });

  it("keeps empty projects renderable", () => {
    expect(getProjectDuration(createEmptyProject())).toBe(1);
  });
});
