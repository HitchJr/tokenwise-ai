/**
 * A teaching tokenizer: it splits text into token-like pieces so visitors can SEE
 * what a token is. Real models use a learned vocabulary (byte-pair encoding),
 * so exact counts differ, but the behavior is similar:
 *  - common short words are one token, often including the space before them
 *  - long or rare words are split into several pieces
 *  - punctuation and numbers are separate tokens
 *  - non-English text tends to use more tokens per word
 */
const COMMON = new Set(
  "the a an and or but of to in on at for with is are was were be it this that you we they i our your can will not from by as have has do does what how which when who".split(" "),
);

export function tokenize(text: string): string[] {
  const pieces = text.match(/\s*[\p{L}\p{N}]+|\s*[^\s\p{L}\p{N}]|\s+$/gu) ?? [];
  const tokens: string[] = [];
  for (const piece of pieces) {
    const word = piece.trim();
    const lead = piece.slice(0, piece.length - word.length);
    const isAscii = /^[\x00-\x7F]*$/.test(word);
    // Short or very common English words: one token.
    if (word.length <= 5 || COMMON.has(word.toLowerCase())) {
      tokens.push(piece);
      continue;
    }
    // Longer words: split into chunks. Non-English letters get smaller chunks.
    const size = isAscii ? 4 : 2;
    let first = true;
    for (let i = 0; i < word.length; i += size) {
      const chunk = word.slice(i, i + size);
      tokens.push(first ? lead + chunk : chunk);
      first = false;
    }
  }
  return tokens;
}
