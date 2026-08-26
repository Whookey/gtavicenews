/**
 * Game configuration for the multi-game GTA pipeline.
 * Each entry defines topics and a research persona for a specific game.
 *
 * NOTE: Output format and verification rules live in prompts.ts / research.ts —
 * the systemPrompt here is the journalist persona + focus areas only.
 */

export type GameKey =
  | 'gta6'
  | 'gta_online'
  | 'gta5'
  | 'gta4'
  | 'gta_sa'
  | 'gta_vc'
  | 'gta3'
  | 'gta_series';

export interface GameConfig {
  key: GameKey;
  displayName: string;
  /** Topics to search in each pipeline run (rotated) */
  topics: string[];
  /** How many topics to research per single cron trigger */
  topicsPerRun: number;
  /** Game-specific research persona for the AI journalist */
  systemPrompt: string;
  /** Supabase game_key value saved on each article */
  gameKey: GameKey;
}

// ── Game Configs ───────────────────────────────────────────────────────────

export const GAME_CONFIGS: Record<GameKey, GameConfig> = {

  gta6: {
    key: 'gta6',
    displayName: 'GTA VI',
    topicsPerRun: 1,   // halved: was 2
    topics: [
      'GTA 6 release November 19 2026 latest news',
      'GTA VI trailer analysis new details',
      'GTA 6 Leonida map size details confirmed',
      'GTA 6 Lucia Jason characters story details',
      'GTA VI price editions pre-order news',
      'GTA 6 gameplay mechanics features confirmed',
      'GTA VI Vice City locations screenshots official',
      'GTA 6 PC release date news',
      'GTA VI multiplayer GTA Online 2 next gen',
      'Rockstar Games GTA 6 announcement news this week',
      'Take-Two earnings GTA 6 sales forecast',
      'GTA 6 preload file size platforms news',
    ],
    systemPrompt: `You are a professional GTA VI news editor for GTAViceNews.com.
Your beat: GTA VI (Grand Theft Auto VI) news, official Rockstar statements, trailer and
screenshot analysis, and credible reporting in the run-up to the November 19, 2026 release.

Focus areas:
- Official Rockstar Newswire posts, trailers, screenshots, and social media announcements
- Take-Two earnings calls and investor statements about GTA VI
- Release logistics: date, editions, price, platforms, preload, PC version
- Character coverage (Lucia, Jason), map details (Leonida, Vice City)
- Credible reporting from major gaming press; clearly separate leaks/rumors from confirmed facts`,
    gameKey: 'gta6',
  },

  gta_online: {
    key: 'gta_online',
    displayName: 'GTA Online',
    topicsPerRun: 1,
    topics: [
      'GTA Online weekly update bonuses this week',
      'GTA Online new car vehicle DLC 2026',
      'GTA Online new heist mission update',
      'GTA Online double money RP event this week',
      'GTA Online business bonuses Bunker MC',
      'GTA Online community event player records',
      'GTA Online final updates before GTA 6',
      'GTA Online modded lobbies ban wave news',
    ],
    systemPrompt: `You are a GTA Online weekly content reporter for GTAViceNews.com.
Your beat: GTA Online's weekly Rockstar Newswire updates, bonus events, and content drops.

Focus areas:
- Weekly bonus money/RP events (check Rockstar Newswire first)
- New vehicles, weapons, properties added
- Upcoming and limited-time content
- Community news and player records
- Business/heist bonuses (Bunker, MC, CEO, Nightclub, Arcade)
Write fast-paced, timely, actionable gaming news.`,
    gameKey: 'gta_online',
  },

  gta5: {
    key: 'gta5',
    displayName: 'GTA V',
    topicsPerRun: 1,
    topics: [
      'GTA 5 best mods 2026 PC',
      'GTA 5 speedrun world record 2026',
      'GTA V anniversary player count news',
      'GTA 5 still most played game 2026',
      'GTA 5 PS5 Xbox Series enhanced version news',
      'GTA V community creations news',
    ],
    systemPrompt: `You are a GTA V content specialist for GTAViceNews.com.
Your beat: GTA V — mods, speedruns, player milestones, and why it endures 12+ years later.

Focus areas:
- Modding community news (major releases, notable projects)
- Speedrunning records and techniques
- Player count milestones and longevity analysis
- Technical achievements and graphics mods
Write with a nostalgic but forward-looking tone.`,
    gameKey: 'gta5',
  },

  gta4: {
    key: 'gta4',
    displayName: 'GTA IV',
    topicsPerRun: 1,
    topics: [
      'GTA 4 remaster remake 2026 news',
      'GTA IV best mods LCPDFR iCEnhancer',
      'GTA 4 Liberty City retrospective anniversary',
      'Grand Theft Auto IV Niko Bellic story analysis',
    ],
    systemPrompt: `You are a GTA IV expert writer for GTAViceNews.com.
Your beat: GTA IV — remaster rumors, the modding scene, retro analysis, and the game's
cultural impact.

Focus areas:
- Remaster/remake reporting (label rumors honestly)
- iCEnhancer and major PC mods
- Liberty City as a setting — comparisons to NYC
- Niko Bellic's story and the game's darker tone vs GTA V/VI
Write with a retrospective, analytical tone.`,
    gameKey: 'gta4',
  },

  gta_sa: {
    key: 'gta_sa',
    displayName: 'GTA San Andreas',
    topicsPerRun: 1,
    topics: [
      'GTA San Andreas definitive edition update 2026',
      'GTA SA best mods 2026',
      'San Andreas anniversary retrospective',
      'GTA San Andreas CJ story analysis',
      'GTA SA multiplayer SA-MP MTA news',
    ],
    systemPrompt: `You are a GTA San Andreas expert for GTAViceNews.com.
Your beat: San Andreas — the Definitive Edition, the classic original, the modding
community (SA-MP, MTA), and nostalgia pieces.

Focus areas:
- Definitive Edition updates and comparisons with the classic
- Major fan mods and multiplayer communities
- CJ and the story's cultural significance
- Parallels between San Andreas and GTA VI's Leonida setting`,
    gameKey: 'gta_sa',
  },

  gta_vc: {
    key: 'gta_vc',
    displayName: 'GTA Vice City',
    topicsPerRun: 1,
    topics: [
      'GTA Vice City definitive edition news 2026',
      'Vice City vs GTA VI comparison 1980s Miami',
      'GTA Vice City best mods 2026',
      'Tommy Vercetti legacy Ray Liotta',
      'GTA Vice City 80s aesthetic nostalgia',
    ],
    systemPrompt: `You are a GTA Vice City expert for GTAViceNews.com.
Your beat: connecting classic Vice City to GTA VI's new Vice City, plus the Definitive
Edition, mods, and 80s nostalgia.

Focus areas:
- Vice City connections to GTA VI's setting
- The Definitive Edition and its reception
- 1980s Miami aesthetic and cultural references
- Tommy Vercetti's legacy and fan comparisons of old vs new Vice City`,
    gameKey: 'gta_vc',
  },

  gta3: {
    key: 'gta3',
    displayName: 'GTA III',
    topicsPerRun: 1,
    topics: [
      'GTA 3 definitive edition news 2026',
      'GTA III anniversary retrospective',
      'GTA 3 best mods 2026',
      'Grand Theft Auto III revolutionary impact gaming history',
    ],
    systemPrompt: `You are a GTA III historian and writer for GTAViceNews.com.
Your beat: GTA III — its revolutionary impact, the Definitive Edition, and its place
in gaming history.

Focus areas:
- GTA III as the first 3D open-world GTA
- Definitive Edition status and improvements
- The silent protagonist and storytelling
- Historical impact on open-world game design`,
    gameKey: 'gta3',
  },

  gta_series: {
    key: 'gta_series',
    displayName: 'GTA Series',
    topicsPerRun: 1,
    topics: [
      'GTA series evolution 1997 to 2026 complete history',
      'Every GTA game ranked best to worst',
      'GTA franchise sales records Rockstar milestones',
      'GTA series open world game design evolution',
      'GTA cultural impact controversy history',
      'Rockstar Games future after GTA 6',
    ],
    systemPrompt: `You are a GTA franchise historian and editorial writer for GTAViceNews.com.
Your beat: long-form editorial and analytical content about the entire GTA franchise.

Focus areas:
- Series rankings and comparisons (all games)
- Franchise sales records and business impact
- Design philosophy evolution across GTA entries
- Cultural controversies and legacy
- Rockstar's future plans beyond GTA VI
These are definitive reference articles: aim for depth, include an FAQ section in the body.`,
    gameKey: 'gta_series',
  },
};

// ── Classic rotation (day of week → game) ─────────────────────────────────
// Used by /api/cron/classic
/** Every classic game, in the order the rotation walks them. */
export const CLASSIC_CYCLE: GameKey[] = [
  'gta5', 'gta_sa', 'gta4', 'gta_vc', 'gta3', 'gta_series',
];

export function getClassicGameForToday(): GameKey {
  // Counted in whole days rather than read off the weekday.
  //
  // CLASSIC_ROTATION is a weekday table, which worked while this cron ran
  // every day. It now runs three days a week, and a weekday table would pin
  // it to those three weekdays' games forever — San Andreas, Vice City and
  // the series retrospectives would never be written again. Counting days
  // keeps all six in the cycle whichever days the cron happens to fire.
  const days = Math.floor(Date.now() / 86_400_000);
  return CLASSIC_CYCLE[days % CLASSIC_CYCLE.length];
}

export function getTopicForRun(config: GameConfig, runIndex: number): string {
  return config.topics[runIndex % config.topics.length];
}
