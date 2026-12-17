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
  function shuffledDeck(excludeFirst) {
    const result = cards.slice();
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    if (result.length > 1 && result[0].id === excludeFirst) {
      [result[0], result[1]] = [result[1], result[0]];
    }
    return result;
  }
  const storageKey = 'deniz-esek-destesi-v1';
  function saveDeck() {
    try {
      sessionStorage.setItem(storageKey,JSON.stringify({current:current?.id,remaining:deck.map(c=>c.id)}));
    } catch (_) {} // Works normally with storage blocked.
  }
  function restoreDeck() {
    try {
      const saved=JSON.parse(sessionStorage.getItem(storageKey)||'null');
      const chosen=cards.find(c=>c.id===saved?.current);
      if (!chosen || !Array.isArray(saved.remaining) || new Set(saved.remaining).size!==saved.remaining.length ||
          saved.remaining.some(id=>id===chosen.id||!cards.some(c=>c.id===id))) return false;
      deck=saved.remaining.map(id=>cards.find(c=>c.id===id));
      reveal(chosen,false);
      return true;
    } catch (_) { return false; }
  }
  function setStatus(text) { status.textContent = text; }
  function linkFor(c) { return canonical + '#esek-karti-' + encodeURIComponent(c.id); }
  function filename(c) { return 'deniz-mukaddes-turet-' + c.id + '.png'; }
  async function prepareFile(c, token) {
    try {
      const response = await fetch(asset(c.id));
      if (!response.ok) throw new Error('PNG yüklenemedi');
      const blob = await response.blob();
      if (token === sequence && current === c) sharedFile = new File([blob], filename(c), {type:'image/png'});
    } catch (_) {
      // A network or browser restriction will use the link fallback.
    } finally {
      if (token === sequence) { share.disabled = false; share.removeAttribute("aria-busy"); }
    }
  }
  function reveal(c, animate = true) {
    current = c;
    sharedFile = null;
    share.disabled = true; share.setAttribute("aria-busy","true");
    const token = ++sequence;
    $('card-name').textContent = c.name;
    const image = $('card-illustration');
    image.alt = c.art; image.src = illustration(c.id);
    $('card-quote').textContent = '“' + c.quote + '”';
    $('card-question').textContent = c.question;
    card.style.setProperty('--card-bg',c.theme);
    card.style.setProperty('--card-accent',c.accent);
    download.href = asset(c.id);
    download.download = filename(c);
    back.hidden = true; card.hidden = false; $('card-actions').hidden = false;
    $('share-fallback').hidden = true;
    draw.textContent = 'Başka bir eşek seç';
    setStatus('');
    card.classList.remove('card-reveal');
    if (animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      void card.offsetWidth; card.classList.add('card-reveal');
    }
    prepareFile(c,token);
    saveDeck();
  }
  draw.addEventListener('click', () => {
    if (!deck.length) deck = shuffledDeck(current?.id);
    reveal(deck.shift());
  });
  function showLinkFallback(c) {
    const url = linkFor(c);
    const fallback = $('share-fallback');
    fallback.hidden = false;
    $('share-link').value = url;
    $('share-link').focus();
    $('share-link').select();
    setStatus('Kart bağlantısını kopyalayabilir veya PNG dosyasını indirip hikâyende paylaşabilirsin.');
  }
  async function shareCard() {
    if (!current) return;
    const c = current, url = linkFor(c), file = sharedFile;
    try {
      if (navigator.share) {
        if (file && typeof navigator.canShare === 'function' && navigator.canShare({files:[file]})) {
          await navigator.share({files:[file],title:c.name,text:'Çemberimdeki Vahşi Eşekler — Deniz Mukaddes Türet'});
          setStatus('Kartın paylaşım menüsüne gönderildi.');
          return;
        }
        await navigator.share({title:c.name,text:c.question,url});
        setStatus('Kart bağlantısı paylaşım menüsüne gönderildi. Görseli ayrıca indirebilirsin.');
        return;
      }
    } catch(e) {
      if (e.name === 'AbortError') { setStatus('Paylaşım iptal edildi.'); return; }
    }
    if (navigator.clipboard?.writeText) {
      try { await navigator.clipboard.writeText(url); setStatus('Kart bağlantısı kopyalandı. Görseli Kartı indir ile kaydedebilirsin.'); return; } catch (_) {}
    }
    showLinkFallback(c);
  }
  share.addEventListener('click', shareCard);
  download.addEventListener('click', () => setStatus('1080 × 1920 PNG dosyası indirme için hazır.'));
  // A shared card URL opens the same card, then removes it from this cycle.
  function openSharedCard() {
    const prefix='#esek-karti-';
    if (!location.hash.startsWith(prefix)) return;
    let id;
    try { id=decodeURIComponent(location.hash.slice(prefix.length)); } catch (_) { return; }
    const c=cards.find(item=>item.id===id);
    if (!c) return;
    deck=shuffledDeck().filter(item=>item.id!==id);
    reveal(c,false);
    requestAnimationFrame(()=>$('esek-kartlari').scrollIntoView({block:'start'}));
  }
  if (location.hash.startsWith("#esek-karti-")) openSharedCard();
  else restoreDeck();
  addEventListener('hashchange',openSharedCard);
})();
