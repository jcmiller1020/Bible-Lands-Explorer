// The three things you can practice, and how much experience (XP) each level takes.
export const SKILLS = {
  hebrew: { name: 'Hebrew', ranks: ['Beginner', 'Learner', 'Student', 'Copyist', 'Scribe', 'Skilled scribe', 'Master scribe'] },
  greek: { name: 'Greek', ranks: ['Beginner', 'Learner', 'Student', 'Copyist', 'Scribe', 'Skilled scribe', 'Master scribe'] },
  memory: { name: 'Scripture memory', ranks: ['Beginner', 'Listener', 'Learner', 'Student', 'Reciter', 'Teacher', 'Keeper of the word'] },
};
const need = n => 30 * n * (n - 1); // XP needed to reach level n: 0, 60, 180, 360, 600...
export function levelOf(k, xp) { let n = 1; while (xp >= need(n + 1)) n++; const a = need(n), b = need(n + 1); return { n, rank: SKILLS[k].ranks[Math.min(n, SKILLS[k].ranks.length) - 1], into: xp - a, of: b - a, part: (xp - a) / (b - a), xp }; }
export const bar = (k, xp) => { const l = levelOf(k, xp); return `<div class="sk"><div><b>${SKILLS[k].name}</b><span>Level ${l.n} · ${l.rank}</span></div><div class="jn-p" role="progressbar" aria-label="${SKILLS[k].name}, level ${l.n}" aria-valuemin="0" aria-valuemax="${l.of}" aria-valuenow="${l.into}"><u style="width:${(l.part * 100).toFixed(1)}%"></u></div><small>${l.into} of ${l.of} XP to level ${l.n + 1}</small></div>`; };
