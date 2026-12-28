// Saves the copy of the LeetCode numbers that the site shows until fresh ones arrive.
import { writeFile } from 'node:fs/promises';
import { fetchLeetCode } from '../shared/leetcode.js';

const profile = await fetchLeetCode();
await writeFile(new URL('../src/data/leetcode.json', import.meta.url), `${JSON.stringify(profile, null, 2)}\n`);
console.log(`Saved ${profile.solved.all} solved problems and ${Object.keys(profile.days).length} active days.`);
