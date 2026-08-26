import { headers } from 'next/headers';

// Matches search/social crawlers, uptime/SEO tools, AI scrapers, and headless
// browser automation. A missing User-Agent is also treated as a bot since no
// real browser omits it.
const BOT_UA_PATTERN =
  /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|whatsapp|telegrambot|discordbot|slackbot|embedly|quora link preview|showyoubot|outbrain|pinterest|vkshare|w3c_validator|ahrefsbot|semrushbot|mj12bot|dotbot|petalbot|yandexbot|baiduspider|duckduckbot|applebot|gptbot|chatgpt-user|ccbot|claudebot|anthropic-ai|perplexitybot|google-extended|bytespider|amazonbot|headlesschrome|phantomjs|puppeteer|lighthouse|pagespeed|curl\/|wget\/|python-requests|axios\/|node-fetch/i;

/** True for AI/search crawlers, bots, and scripted requests — not real visitors. */
export async function isBotRequest(): Promise<boolean> {
  const h = await headers();
  const ua = h.get('user-agent') ?? '';
  if (!ua) return true;
  return BOT_UA_PATTERN.test(ua);
}
