import fs from 'fs';
import { TwitterApi } from 'twitter-api-v2';

for (const line of fs.readFileSync('.env.local', 'utf-8').split(/\r?\n/)) {
  const m = line.match(/^([^#=]+)=(.*)$/);
  if (m) process.env[m[1].trim()] = m[2].trim();
}

async function main() {
  const client = new TwitterApi({
    appKey: process.env.X_API_KEY!,
    appSecret: process.env.X_API_SECRET!,
    accessToken: process.env.X_ACCESS_TOKEN!,
    accessSecret: process.env.X_ACCESS_TOKEN_SECRET!,
  });

  const me = await client.v2.me();
  console.log(`Authenticated as @${me.data.username} (${me.data.id})`);

  const timeline = await client.v2.userTimeline(me.data.id, {
    max_results: 10,
    'tweet.fields': ['created_at', 'public_metrics'],
  });

  const tweets = timeline.tweets;
  console.log(`\nRecent tweets (${tweets.length}):`);
  for (const t of tweets) {
    const m = t.public_metrics;
    console.log(`  [${t.created_at}] ${t.text.split('\n')[0].slice(0, 70)}`);
    if (m) console.log(`      likes=${m.like_count} rt=${m.retweet_count} replies=${m.reply_count}`);
  }
}

main().catch(err => {
  console.error('X audit failed:', err?.message ?? err);
  process.exit(1);
});
