import { expect, test } from "bun:test";
import { presenceLabel } from "./chat.type";

test("presenceLabel buckets seconds since last seen", () => {
  expect(presenceLabel(null)).toBeNull();
  expect(presenceLabel(0)).toBe("online");
  expect(presenceLabel(59)).toBe("online");
  expect(presenceLabel(60)).toBe("1m");
  expect(presenceLabel(59 * 60)).toBe("59m");
  expect(presenceLabel(3600)).toBe("1h");
  expect(presenceLabel(86_400 * 3)).toBe("3d");
  expect(presenceLabel(86_400 * 15)).toBe("2w");
});
