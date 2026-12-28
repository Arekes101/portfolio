const wordsIn = (text) => text.toLowerCase().match(/[\p{L}\p{N}_]+/gu) ?? [];

/**
 * Searches lines by the words they share with a question.
 * This is BM25+ with the same settings as KnowledgeHub: rare words count more, long lines count less.
 */
export function createSearch(lines, { k1 = 1.5, b = 0.75, delta = 1 } = {}) {
  const documents = lines.map(wordsIn);
  const averageLength = documents.reduce((sum, words) => sum + words.length, 0) / documents.length;
  const linesWith = new Map();
  for (const words of documents) for (const word of new Set(words)) linesWith.set(word, (linesWith.get(word) ?? 0) + 1);

  const score = (words, asked) => asked.reduce((sum, word) => {
    const times = words.filter((other) => other === word).length;
    const rarity = Math.log((lines.length + 1) / linesWith.get(word));
    return sum + rarity * (delta + (times * (k1 + 1)) / (k1 * (1 - b + (b * words.length) / averageLength) + times));
  }, 0);

  /** Returns the best line and the words that led to it, or null when no word matches. */
  return (question) => {
    const asked = wordsIn(question).filter((word) => linesWith.has(word));
    if (!asked.length) return null;
    const scores = documents.map((words) => score(words, asked));
    const line = scores.indexOf(Math.max(...scores));
    return { line, words: [...new Set(asked)].filter((word) => documents[line].includes(word)) };
  };
}
