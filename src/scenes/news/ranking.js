/**
 * How NewsLens sorts stories for one reader, the same as in its rlService.js. Each topic has a weight. What the reader
 * does pulls it towards a reward, and now and then a topic with a low weight gets another chance.
 */
export const TOPICS = ['technology', 'business', 'sports', 'science', 'world', 'entertainment', 'health', 'politics'];
const PULL = 0.15;
const CHANCE = 0.1;

export const newReader = () => Object.fromEntries(TOPICS.map((topic) => [topic, 1]));

const REWARDS = { save: 10, share: 9, like: 8, dislike: -8, read: 5 };
/** Reading longer is worth more, and leaving a story within two seconds counts against its topic. */
const rewardFor = (event, seconds) => REWARDS[event] ?? [[15, 5], [5, 3], [2, 1], [0, -4]].find(([least]) => seconds >= least)[1];

/** The weights after the reader did something with a story: `save`, `like`, `dislike`, `read`, or `stay` for some seconds. */
export function learn(weights, topic, event, seconds = 0) {
  const weight = weights[topic];
  return { ...weights, [topic]: Number(Math.max(0.1, weight + PULL * (rewardFor(event, seconds) - weight)).toFixed(3)) };
}

function reasonFor({ topic, weight, isChance }) {
  if (isChance) return `Recommended to explore your interest in ${topic}.`;
  if (weight >= 2.5) return `Recommended because you liked, saved or spent time on ${topic} articles.`;
  if (weight <= 0.5) return `Ranked lower due to recent fast skips in ${topic}.`;
  if (weight === 1) return `From ${topic}, which you have not rated yet.`;
  return `Matches your reading habits in ${topic}.`;
}

/** The stories in their order, each with its score and the reason for its place. `takesChance` is true one time in ten. */
export function rank(stories, weights, takesChance = Math.random() < CHANCE) {
  const sorted = stories
    .map((story) => ({
      ...story,
      weight: Number(weights[story.topic].toFixed(2)),
      score: Number((weights[story.topic] * Math.max(0.6, 1 - (story.hours / 48) * 0.4)).toFixed(2)),
      isChance: false,
    }))
    .sort((a, b) => b.score - a.score);

  if (takesChance && sorted.length > 3) {
    const lowest = Object.keys(weights).reduce((least, topic) => (weights[topic] < weights[least] ? topic : least), TOPICS[0]);
    const index = sorted.findIndex(({ topic }) => topic === lowest);
    if (index > 2) {
      const [story] = sorted.splice(index, 1);
      sorted.splice(1, 0, { ...story, isChance: true, score: Number((story.score + 1.5).toFixed(2)) });
    }
  }
  return sorted.map((story) => ({ ...story, reason: reasonFor(story) }));
}

const listOf = (words) => new Intl.ListFormat('en-GB').format(words);

/** What the weights say about the reader, in words. */
export function describeReader(weights) {
  const by = (sign) => (a, b) => sign * (weights[a] - weights[b]);
  const liked = TOPICS.filter((topic) => weights[topic] >= 2).sort(by(-1)).slice(0, 3);
  const skipped = TOPICS.filter((topic) => weights[topic] <= 0.5).sort(by(1)).slice(0, 3);
  const parts = [liked.length && `likes ${listOf(liked)}`, skipped.length && `skips ${listOf(skipped)}`].filter(Boolean);
  return parts.length ? `someone who ${parts.join(' and ')}` : 'someone it does not know yet';
}
