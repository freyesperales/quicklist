import { describe, expect, it } from "vitest";
import {
  CODE_ALPHABET,
  CODE_LENGTH,
  CODE_REGEX,
  generateCode,
  isValidCode,
} from "../src/lib/codes";

describe("codes", () => {
  it("produces codes of exactly CODE_LENGTH characters", () => {
    for (let i = 0; i < 100; i++) {
      expect(generateCode()).toHaveLength(CODE_LENGTH);
    }
  });

  it("only uses characters from the safe alphabet", () => {
    const safe = new Set(CODE_ALPHABET.split(""));
    for (let i = 0; i < 1000; i++) {
      const code = generateCode();
      for (const ch of code) {
        expect(safe.has(ch)).toBe(true);
      }
    }
  });

  it("excludes ambiguous characters 0, O, 1, I, L", () => {
    const banned = new Set(["0", "O", "1", "I", "L"]);
    for (const ch of CODE_ALPHABET) {
      expect(banned.has(ch)).toBe(false);
    }
    for (let i = 0; i < 500; i++) {
      const code = generateCode();
      for (const ch of code) expect(banned.has(ch)).toBe(false);
    }
  });

  it("matches CODE_REGEX", () => {
    for (let i = 0; i < 500; i++) {
      expect(CODE_REGEX.test(generateCode())).toBe(true);
    }
  });

  it("has zero collisions across 10,000 generations", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 10_000; i++) {
      const code = generateCode();
      expect(seen.has(code)).toBe(false);
      seen.add(code);
    }
    expect(seen.size).toBe(10_000);
  });

  it("isValidCode rejects malformed inputs", () => {
    expect(isValidCode("")).toBe(false);
    expect(isValidCode("abcdef")).toBe(false); // lowercase
    expect(isValidCode("ABCDE")).toBe(false); // short
    expect(isValidCode("ABCDEFG")).toBe(false); // long
    expect(isValidCode("ABCDE0")).toBe(false); // banned char
    expect(isValidCode("ABCDEO")).toBe(false);
    expect(isValidCode("ABCDE1")).toBe(false);
    expect(isValidCode("ABCDEI")).toBe(false);
    expect(isValidCode("ABCDEL")).toBe(false);
  });

  it("isValidCode accepts known-good codes", () => {
    expect(isValidCode("ABCDEF")).toBe(true);
    expect(isValidCode("23456X")).toBe(true);
    for (let i = 0; i < 200; i++) {
      expect(isValidCode(generateCode())).toBe(true);
    }
  });
});
