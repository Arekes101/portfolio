// Runs on Vercel. Browsers cannot ask LeetCode directly, so this asks for them and keeps the answer for six hours.
import { fetchLeetCode } from '../shared/leetcode.js';

export async function GET() {
  try {
    return Response.json(await fetchLeetCode(), {
      headers: { 'Cache-Control': 'public, max-age=0, s-maxage=21600, stale-while-revalidate=604800' },
    });
  } catch (error) {
    console.error(error);
    return Response.json({ error: 'LeetCode did not answer.' }, { status: 502 });
  }
}
