import { useEffect, useState } from 'react';
import saved from '../../data/leetcode.json';

/** Starts with the numbers saved in the project and swaps in fresh ones when the server has them. */
export function useLeetCode() {
  const [profile, setProfile] = useState(saved);

  useEffect(() => {
    const stop = new AbortController();
    fetch('/api/leetcode', { signal: stop.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((fresh) => {
        if (fresh?.solved?.all >= saved.solved.all && fresh.days) setProfile(fresh);
      })
      .catch(() => {}); // offline, or hosted without the function: the saved numbers stay
    return () => stop.abort();
  }, []);

  return profile;
}
