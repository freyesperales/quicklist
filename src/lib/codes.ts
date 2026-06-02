import { randomBytes } from "node:crypto";

// Excludes 0, O, 1, I, L for phone legibility
export const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const CODE_LENGTH = 6;
export const CODE_REGEX = /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/;

export function generateCode(): string {
  const alphabetLen = CODE_ALPHABET.length;
  // Reject-sampling via 8-bit reads; alphabet len 31 → mask 31, reject ≥31
  const out: string[] = [];
  while (out.length < CODE_LENGTH) {
    const buf = randomBytes(CODE_LENGTH * 2);
    for (let i = 0; i < buf.length && out.length < CODE_LENGTH; i++) {
      const v = buf[i] & 0x1f; // 0..31
      if (v < alphabetLen) {
        out.push(CODE_ALPHABET[v]);
      }
    }
  }
  return out.join("");
}

export function isValidCode(code: string): boolean {
  return CODE_REGEX.test(code);
}
