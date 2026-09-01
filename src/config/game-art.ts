/**
 * Official first-party artwork, by game.
 *
 * Every entry here is Rockstar's own promotional art or an official Steam
 * store screenshot of the game named. That property is the whole point.
 *
 * The version of this site that preceded it illustrated articles two ways,
 * and both were wrong. Stock photographs from Unsplash — one city street
 * reused across fourteen articles spanning five different games — said
 * nothing about the story they sat above. Worse, a hundred articles carried
 * AI-generated neon cityscapes: attractive, entirely invented, and placed
 * under headlines like "Official GTA VI Visual Confirms..." where a reader
 * would reasonably take the picture to BE the official visual the headline
 * describes. An illustration that misleads is a factual error in the same way
 * a wrong date is, and the sourcing rules this newsroom applies to sentences
 * have to apply to pictures too.
 *
 * So the rule is: an image is either the publisher's own image for this exact
 * story, or official art of the game being discussed, or there is no image.
 * Nothing here is generated, and nothing is decorative filler.
 *
 * `description` becomes the alt text and the visible credit line. It says
 * what the image IS, never what the headline claims — an official GTA V
 * screenshot above an article about a new GTA Online vehicle is honest
 * illustration when it is labelled as such, and a lie when it is captioned
 * with the headline.
 */

export interface GameArt {
  url: string;
  /** What this picture actually shows. Used verbatim as alt text. */
  description: string;
  credit: string;
}

export const GAME_ART: Record<string, readonly GameArt[]> = {
  gta5: [
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/271590/ss_32aa18ab3175e3002217862dd5917646d298ab6b.1920x1080.jpg', description: 'Grand Theft Auto V official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/271590/ss_bd944debbec9936769f6dfb39ee456ca605615e3.1920x1080.jpg', description: 'Grand Theft Auto V official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/271590/ss_1487c2c7ddd9a1ae6b55f7e50d5d63ada6915921.1920x1080.jpg', description: 'Grand Theft Auto V official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/271590/ss_ea4a3bab5f7ba3a6fcf8067c2864b9d349fe387c.1920x1080.jpg', description: 'Grand Theft Auto V official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/271590/ss_a5ca40b51e95d5c592e5eb77b3d78d5149ea5fd6.1920x1080.jpg', description: 'Grand Theft Auto V official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/271590/ss_0cb0627d2d4559ae6ca7be60c43a9dc4aa4e1bb3.1920x1080.jpg', description: 'Grand Theft Auto V official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/271590/ss_ea299fb00e9789ce97bc6c690d9f99180bab03ab.1920x1080.jpg', description: 'Grand Theft Auto V official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/271590/ss_7454420b01944e4a0f382c3a2d6c7d3d990561fb.1920x1080.jpg', description: 'Grand Theft Auto V official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/271590/ss_be2b9e45c671f95b8bc9fde58dbbd1154b0b633a.1920x1080.jpg', description: 'Grand Theft Auto V official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/271590/ss_3da42391c6317205177248dea0a48ced89998a8d.1920x1080.jpg', description: 'Grand Theft Auto V official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/271590/ss_43e9c59d968e7f99f1eef065af85b3e542100366.1920x1080.jpg', description: 'Grand Theft Auto V official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3240220/6959cc5d64cce82cb68a27457cfa46fb4d50f897/ss_6959cc5d64cce82cb68a27457cfa46fb4d50f897.1920x1080.jpg', description: 'Grand Theft Auto V Enhanced official screenshot', credit: 'Rockstar Games' },
  ],
  gta_sa: [
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12120/0000003303.1920x1080.jpg', description: 'Grand Theft Auto: San Andreas official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12120/0000003304.1920x1080.jpg', description: 'Grand Theft Auto: San Andreas official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12120/0000003305.1920x1080.jpg', description: 'Grand Theft Auto: San Andreas official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12120/0000003306.1920x1080.jpg', description: 'Grand Theft Auto: San Andreas official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12120/0000003308.1920x1080.jpg', description: 'Grand Theft Auto: San Andreas official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12120/0000003309.1920x1080.jpg', description: 'Grand Theft Auto: San Andreas official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12120/0000003310.1920x1080.jpg', description: 'Grand Theft Auto: San Andreas official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12120/0000003311.1920x1080.jpg', description: 'Grand Theft Auto: San Andreas official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1547000/ss_1a8e1aff75d059f19e3bf673ff2183344bbadbb4.1920x1080.jpg', description: 'Grand Theft Auto: San Andreas - The Definitive Edition official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1547000/ss_a274e6069b8a242ea37cfdd37b7a2fb01fae9315.1920x1080.jpg', description: 'Grand Theft Auto: San Andreas - The Definitive Edition official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1547000/ss_5632eb13385bedc68823e8db8813fddf54acb40d.1920x1080.jpg', description: 'Grand Theft Auto: San Andreas - The Definitive Edition official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1547000/ss_89224e9f19e2caee31985f62c6e39e9e67b4f2a4.1920x1080.jpg', description: 'Grand Theft Auto: San Andreas - The Definitive Edition official screenshot', credit: 'Rockstar Games' },
  ],
  gta_vc: [
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12110/0000003313.1920x1080.jpg', description: 'Grand Theft Auto: Vice City official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12110/0000003314.1920x1080.jpg', description: 'Grand Theft Auto: Vice City official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12110/0000003315.1920x1080.jpg', description: 'Grand Theft Auto: Vice City official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12110/0000003316.1920x1080.jpg', description: 'Grand Theft Auto: Vice City official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12110/0000003317.1920x1080.jpg', description: 'Grand Theft Auto: Vice City official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12110/0000003318.1920x1080.jpg', description: 'Grand Theft Auto: Vice City official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12110/0000003319.1920x1080.jpg', description: 'Grand Theft Auto: Vice City official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12110/0000003320.1920x1080.jpg', description: 'Grand Theft Auto: Vice City official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12110/0000003321.1920x1080.jpg', description: 'Grand Theft Auto: Vice City official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12110/0000003322.1920x1080.jpg', description: 'Grand Theft Auto: Vice City official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12110/0000003323.1920x1080.jpg', description: 'Grand Theft Auto: Vice City official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12110/0000003324.1920x1080.jpg', description: 'Grand Theft Auto: Vice City official screenshot', credit: 'Rockstar Games' },
  ],
  gta3: [
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12100/0000003291.1920x1080.jpg', description: 'Grand Theft Auto III official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12100/0000003292.1920x1080.jpg', description: 'Grand Theft Auto III official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12100/0000003293.1920x1080.jpg', description: 'Grand Theft Auto III official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12100/0000003294.1920x1080.jpg', description: 'Grand Theft Auto III official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12100/0000003295.1920x1080.jpg', description: 'Grand Theft Auto III official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12100/0000003296.1920x1080.jpg', description: 'Grand Theft Auto III official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12100/0000003297.1920x1080.jpg', description: 'Grand Theft Auto III official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12100/0000003298.1920x1080.jpg', description: 'Grand Theft Auto III official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12100/0000003299.1920x1080.jpg', description: 'Grand Theft Auto III official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12100/0000003300.1920x1080.jpg', description: 'Grand Theft Auto III official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12100/0000003301.1920x1080.jpg', description: 'Grand Theft Auto III official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12100/0000003302.1920x1080.jpg', description: 'Grand Theft Auto III official screenshot', credit: 'Rockstar Games' },
  ],
  gta4: [
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12210/0000006360.1920x1080.jpg', description: 'Grand Theft Auto IV official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12210/0000006361.1920x1080.jpg', description: 'Grand Theft Auto IV official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12210/0000006362.1920x1080.jpg', description: 'Grand Theft Auto IV official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12210/0000006363.1920x1080.jpg', description: 'Grand Theft Auto IV official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12210/0000006364.1920x1080.jpg', description: 'Grand Theft Auto IV official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12210/0000006365.1920x1080.jpg', description: 'Grand Theft Auto IV official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12210/0000006367.1920x1080.jpg', description: 'Grand Theft Auto IV official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12210/0000006368.1920x1080.jpg', description: 'Grand Theft Auto IV official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12210/0000006369.1920x1080.jpg', description: 'Grand Theft Auto IV official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12210/0000006371.1920x1080.jpg', description: 'Grand Theft Auto IV official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12210/0000006372.1920x1080.jpg', description: 'Grand Theft Auto IV official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/12210/0000006373.1920x1080.jpg', description: 'Grand Theft Auto IV official screenshot', credit: 'Rockstar Games' },
  ],
  gta6: [
    { url: 'https://i.ytimg.com/vi/QdBZY2fkU-0/maxresdefault.jpg', description: 'Official Grand Theft Auto VI key art: Lucia and Jason in Vice City', credit: 'Rockstar Games' },
    { url: 'https://i.ytimg.com/vi/VQRLujxTm3c/maxresdefault.jpg', description: 'Official Grand Theft Auto VI key art from the second trailer', credit: 'Rockstar Games' },
    { url: 'https://www.rockstargames.com/VI/_next/static/media/an-extended-look.0ijbsha5fo1te.jpg', description: 'Official Grand Theft Auto VI artwork: Lucia and Jason outside a Leonida gas station', credit: 'Rockstar Games' },
    { url: 'https://www.rockstargames.com/VI/_next/static/media/mediaDesktop.11iioep6d3wsf.jpg', description: 'Official Grand Theft Auto VI promotional artwork', credit: 'Rockstar Games' },
    { url: 'https://www.rockstargames.com/VI/-/opengraph-image.jpg', description: 'Official Grand Theft Auto VI cover artwork', credit: 'Rockstar Games' },
  ],
  gta_online: [
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/271590/ss_32aa18ab3175e3002217862dd5917646d298ab6b.1920x1080.jpg', description: 'Grand Theft Auto V official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/271590/ss_bd944debbec9936769f6dfb39ee456ca605615e3.1920x1080.jpg', description: 'Grand Theft Auto V official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/271590/ss_1487c2c7ddd9a1ae6b55f7e50d5d63ada6915921.1920x1080.jpg', description: 'Grand Theft Auto V official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/271590/ss_ea4a3bab5f7ba3a6fcf8067c2864b9d349fe387c.1920x1080.jpg', description: 'Grand Theft Auto V official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/271590/ss_a5ca40b51e95d5c592e5eb77b3d78d5149ea5fd6.1920x1080.jpg', description: 'Grand Theft Auto V official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/271590/ss_0cb0627d2d4559ae6ca7be60c43a9dc4aa4e1bb3.1920x1080.jpg', description: 'Grand Theft Auto V official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/271590/ss_ea299fb00e9789ce97bc6c690d9f99180bab03ab.1920x1080.jpg', description: 'Grand Theft Auto V official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/271590/ss_7454420b01944e4a0f382c3a2d6c7d3d990561fb.1920x1080.jpg', description: 'Grand Theft Auto V official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/271590/ss_be2b9e45c671f95b8bc9fde58dbbd1154b0b633a.1920x1080.jpg', description: 'Grand Theft Auto V official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/271590/ss_3da42391c6317205177248dea0a48ced89998a8d.1920x1080.jpg', description: 'Grand Theft Auto V official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/271590/ss_43e9c59d968e7f99f1eef065af85b3e542100366.1920x1080.jpg', description: 'Grand Theft Auto V official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3240220/6959cc5d64cce82cb68a27457cfa46fb4d50f897/ss_6959cc5d64cce82cb68a27457cfa46fb4d50f897.1920x1080.jpg', description: 'Grand Theft Auto V Enhanced official screenshot', credit: 'Rockstar Games' },
  ],
  gta_series: [
    { url: 'https://i.ytimg.com/vi/QdBZY2fkU-0/maxresdefault.jpg', description: 'Official Grand Theft Auto VI key art: Lucia and Jason in Vice City', credit: 'Rockstar Games' },
    { url: 'https://i.ytimg.com/vi/VQRLujxTm3c/maxresdefault.jpg', description: 'Official Grand Theft Auto VI key art from the second trailer', credit: 'Rockstar Games' },
    { url: 'https://www.rockstargames.com/VI/_next/static/media/an-extended-look.0ijbsha5fo1te.jpg', description: 'Official Grand Theft Auto VI artwork: Lucia and Jason outside a Leonida gas station', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/271590/ss_32aa18ab3175e3002217862dd5917646d298ab6b.1920x1080.jpg', description: 'Grand Theft Auto V official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/271590/ss_bd944debbec9936769f6dfb39ee456ca605615e3.1920x1080.jpg', description: 'Grand Theft Auto V official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/271590/ss_1487c2c7ddd9a1ae6b55f7e50d5d63ada6915921.1920x1080.jpg', description: 'Grand Theft Auto V official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/271590/ss_ea4a3bab5f7ba3a6fcf8067c2864b9d349fe387c.1920x1080.jpg', description: 'Grand Theft Auto V official screenshot', credit: 'Rockstar Games' },
    { url: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/271590/ss_a5ca40b51e95d5c592e5eb77b3d78d5149ea5fd6.1920x1080.jpg', description: 'Grand Theft Auto V official screenshot', credit: 'Rockstar Games' },
  ],
};

/**
 * Stable hash, so the same article always gets the same picture.
 *
 * Rotation matters: Discover and the news carousel both down-rank a
 * publisher whose every card carries an identical thumbnail, and a reader
 * scrolling the index should be able to tell two stories apart at a glance.
 * Deriving the choice from the article id rather than picking at random keeps
 * that variety without the image changing under a reader who returns.
 */
function hash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/** Official art for a game, chosen deterministically from `seed`. */
export function officialArtFor(gameKey: string | null | undefined, seed: string): GameArt | null {
  const list = GAME_ART[gameKey ?? ''] ?? GAME_ART.gta_series;
  if (!list?.length) return null;
  return list[hash(seed) % list.length];
}
