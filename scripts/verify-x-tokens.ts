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
  console.log('Kimlik dogrulama OK ->', `@${me.data.username}`, `(${me.data.name})`);

  // A Read-only token authenticates fine and only fails at post time, so
  // check the granted scope rather than assuming.
  const verify = await client.v1.get('account/verify_credentials.json', { include_email: 'false' }) as Record<string, unknown>;
  console.log('Hesap id:', verify.id_str);
  console.log('\nYazma izni testi: gercek bir tweet atilacak, ardindan hemen silinecek.');
  const stamp = new Date().toISOString();
  const tweet = await client.v2.tweet(`Pipeline baglanti testi ${stamp}`);
  console.log('  Tweet atildi, id =', tweet.data.id);
  await client.v2.deleteTweet(tweet.data.id);
  console.log('  Tweet silindi. YAZMA IZNI VAR.');
}

main().catch(e => {
  console.error('HATA:', e?.data ? JSON.stringify(e.data) : e?.message ?? String(e));
  if (e?.code === 403) console.error('-> 403: token Read-only. Izinleri "Read and write" yapip token yenilemelisin.');
  if (e?.code === 401) console.error('-> 401: token/secret gecersiz veya yanlis kopyalanmis.');
  process.exit(1);
});
