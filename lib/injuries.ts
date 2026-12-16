import db from './db';
import { populateRosterForGame } from './nhl';

// ESPN's public league-wide injury feed. Free, no key. Filtered to MIN.
// Statuses seen: "Out", "Day-To-Day", "Injured Reserve".
const ESPN_INJURIES =
  'https://site.api.espn.com/apis/site/v2/sports/hockey/nhl/injuries';

interface EspnInjury {
  name: string;
  status: string;
  note: string;
}

// Per-game throttle so page loads don't hammer ESPN — refresh at most
// once every 15 minutes per game.
const lastRefresh = new Map<number, number>();
const REFRESH_MS = 15 * 60 * 1000;

function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim();
}

async function fetchMinInjuries(): Promise<EspnInjury[]> {
  const res = await fetch(ESPN_INJURIES, { cache: 'no-store' });
  if (!res.ok) throw new Error(`ESPN injuries API ${res.status}`);
  const data = await res.json();
  const min = (data.injuries || []).find(
    (t: any) => t.displayName === 'Minnesota Wild' || t.displayName === 'Wild'
  );
  return (min?.injuries || []).map((i: any) => ({
    name: i.athlete?.displayName || '',
    status: i.status || 'Out',
    note: i.injury?.type
      ? `${i.injury.type}${i.injury.returnDate ? ` — est. return ${i.injury.returnDate.slice(0, 10)}` : ''}`
      : (i.shortComment || ''),
  })).filter((i: EspnInjury) => i.name);
}

// Flags roster players on the injury report and clears flags for players
// who came off it. Also re-runs roster population so late call-ups show
// up (they're marked late_addition when the game is past 'upcoming').
// A player's flag never blocks picking by itself once admin_override is set.
export async function refreshInjuries(gameId: number, force = false): Promise<{ refreshed: boolean; injured: number }> {
  const now = Date.now();
  if (!force && (lastRefresh.get(gameId) || 0) + REFRESH_MS > now) {
    return { refreshed: false, injured: -1 };
  }

  const game: any = db.prepare('SELECT status FROM games WHERE id = ?').get(gameId);
  if (!game || !['upcoming', 'drafting', 'ready', 'in_progress'].includes(game.status)) {
    return { refreshed: false, injured: -1 };
  }

  lastRefresh.set(gameId, now);

  try {
    // Call-ups mid-draft get flagged so the admin decides if they're pickable
    await populateRosterForGame(gameId);

    const injuries = await fetchMinInjuries();
    const byName = new Map(injuries.map(i => [normalizeName(i.name), i]));

    const roster: any[] = db.prepare('SELECT id, name FROM hockey_players WHERE game_id = ?').all(gameId);
    let flagged = 0;
    const update = db.prepare('UPDATE hockey_players SET injury_status = ?, injury_note = ? WHERE id = ?');
    for (const hp of roster) {
      const hit = byName.get(normalizeName(hp.name));
      update.run(hit?.status || null, hit?.note || null, hp.id);
      if (hit) flagged++;
    }
    return { refreshed: true, injured: flagged };
  } catch (e) {
    console.error('[injuries] refresh failed:', e);
    return { refreshed: false, injured: -1 };
  }
}
