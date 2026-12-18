import { expect, it } from "vitest";
import { parseName, parsePhone } from "./patient";

it("accepts Indian mobile numbers in the usual formats", () => {
  for (const input of ["9876543210", "+91 98765 43210", "098765-43210", "919876543210"]) {
    expect(parsePhone(input)).toBe("+919876543210");
  }
});

it("rejects other numbers", () => {
  for (const input of ["", "12345", "1234567890", "98765432101", "+1 987 654 3210", "98765abc10"]) {
    expect(parsePhone(input)).toBeNull();
  }
});

it("tidies names and rejects empty or very long ones", () => {
  expect(parseName("  Asha   Rao ")).toBe("Asha Rao");
  expect(parseName("ஆஷா")).toBe("ஆஷா");
  expect(parseName("   ")).toBeNull();
  expect(parseName("a".repeat(101))).toBeNull();
});
