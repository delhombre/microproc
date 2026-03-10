/** 16-bit signed word (-32768 to 32767) */
export function clampWord(value: number): number {
  const v = value & 0xffff;
  return v > 0x7fff ? v - 0x10000 : v;
}

export function wordToHex(value: number): string {
  return (value & 0xffff).toString(16).toUpperCase().padStart(4, "0");
}

export function wordToUnsigned(value: number): number {
  return value & 0xffff;
}
