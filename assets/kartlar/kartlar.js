/* Deniz Mukaddes Türet — kart destesi.
 * Kart metinlerini kartlar-veri.js içinde değiştirebilirsin.
 * Yeni kart için aynı id ile -resim.png ve .png dosyalarını ekle.
 * Tek oturum içinde 10 kart bitene kadar tekrar yok; hiçbir kişisel veri saklanmaz.
 */
(() => {
  'use strict';
  const cards = window.ESEK_KARTLARI;
  if (!Array.isArray(cards) || !cards.length) return;
  const $ = id => document.getElementById(id);
  const draw = $('draw-card'), share = $('share-card'), download = $('download-card');
  const card = $('chosen-card'), back = $('card-back'), status = $('card-status');
  const asset = id => 'assets/kartlar/' + id + '.png';
  const illustration = id => 'assets/kartlar/' + id + '-resim.png';
  const canonical = 'https://denizmukaddes.github.io/';
  let deck = [], current = null, sharedFile = null, sequence = 0;
  const handle = '@masalcifare';
  for (const face of [card, back]) {
    const link = document.createElement('a');
    link.href = 'https://www.instagram.com/masalcifare/';
    link.textContent = handle;
    link.style.cssText = 'display:block;color:var(--green);font-size:.88rem;font-weight:600;margin-top:.25rem';
    if (face === back) link.tabIndex = -1;
    face.querySelector('.card-signature').after(link);
  }
  let fileUrl;
  function shuffledDeck(excludeFirst) {
    const result = cards.slice();
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
