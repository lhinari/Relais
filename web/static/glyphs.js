// Pictogrammes pleins des événements (alertes, listes).
const G = {
  heart: 'M12 21s-9-5.4-9-12a5.2 5.2 0 0 1 9-3.6A5.2 5.2 0 0 1 21 9c0 6.6-9 12-9 12z',
  star: 'M12 2.2l3 6.3 6.9.9-5 4.8 1.2 6.9L12 17.8l-6.1 3.3 1.2-6.9-5-4.8 6.9-.9z',
  gift: 'M3 8.5A1.5 1.5 0 0 1 4.5 7H7a3.2 3.2 0 0 1 5-3.9A3.2 3.2 0 0 1 17 7h2.5A1.5 1.5 0 0 1 21 8.5V11h-8V7h-2v4H3zM4 12.5h7V21H5.5A1.5 1.5 0 0 1 4 19.5zM13 12.5h7v7a1.5 1.5 0 0 1-1.5 1.5H13z',
  gem: 'M6.5 3h11L22 9 12 21.5 2 9zM8 9l4 8.5L16 9z',
  flag: 'M5 2.5a1.2 1.2 0 0 1 1.2 1.2v.4c4-1.8 7 1.9 12.3.1a.8.8 0 0 1 1.1.8v8.3a1 1 0 0 1-.7.9c-5.2 1.8-8.4-1.8-12.7-.2v6.8a1.2 1.2 0 0 1-2.4 0V3.7A1.2 1.2 0 0 1 5 2.5z',
  spark: 'M12 1.5l2.5 7.9 7.9 2.6-7.9 2.5L12 22.5l-2.5-8L1.6 12l7.9-2.6z',
  flame: 'M12.5 1.5c.8 4.2-6 7-6 13a5.8 5.8 0 0 0 11.5.5c.2-2.7-1.2-4.6-2.2-5.9-.4 1.7-1.2 2.6-2.3 3 .9-3.8.7-7.8-1-10.6z',
  coin: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 4.5 1.7 3.5 3.8.5-2.8 2.7.7 3.8-3.4-1.8L8.6 17l.7-3.8L6.5 10.5l3.8-.5z',
};
const OF = { follow: 'heart', sub: 'star', resub: 'star', giftsub: 'gift', giftbomb: 'gift', cheer: 'gem', raid: 'flag', redeem: 'spark', tip: 'coin', hypestart: 'flame', hypelevel: 'flame', hypeend: 'flame' };

export const glyph = kind => `<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${G[OF[kind] || kind] || G.spark}"/></svg>`;
