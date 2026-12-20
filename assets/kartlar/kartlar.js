(() => {
  'use strict';
  const cards = window.ESEK_KARTLARI;
  if (!Array.isArray(cards) || !cards.length) return;
  const $ = id => document.getElementById(id);
  const draw = $('draw-card');
  const share = $('share-card');
  const download = $('download-card');
  const card = $('chosen-card');
  const back = $('card-back');
  const status = $('card-status');
  const handle = '@masalcifare';
  const canonical = 'https://denizmukaddes.github.io/';
  let deck = [], current = null, sharedFile = null;
  let sequence = 0, fileUrl;

  for (const face of [card, back]) {
    const link = document.createElement('a');
    link.href = 'https://www.instagram.com/masalcifare/';
    link.textContent = handle;
    link.style.cssText = 'display:block;color:var(--green);font-size:.88rem;font-weight:600;margin-top:.25rem';
    if (face === back) link.tabIndex = -1;
    face.querySelector('.card-signature').after(link);
  }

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
      sessionStorage.setItem(storageKey, JSON.stringify({
        current: current?.id,
        remaining: deck.map(c => c.id)
      }));
    } catch (_) {}
  }

  function restoreDeck() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(storageKey) || 'null');
      const chosen = cards.find(c => c.id === saved?.current);
      if (!chosen || !Array.isArray(saved.remaining)) return;
      deck = saved.remaining.map(id => cards.find(c => c.id === id)).filter(Boolean);
      reveal(chosen, false);
    } catch (_) {}
  }

  function setStatus(text) {
    status.textContent = text;
  }

  function linkFor(c) {
    return canonical + '#esek-karti-' + encodeURIComponent(c.id);
  }

  function filename(c) {
    return 'masalcifare-' + c.id + '.png';
  }

  async function prepareFile(c, token) {
    try {
      const img = new Image();
      img.src = 'assets/kartlar/' + c.id + '.png';
      await img.decode();
      if (token !== sequence) return;
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      ctx.scale(canvas.width / 1080, canvas.height / 1920);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#203b30';
      ctx.font = 'bold 36px Arial, sans-serif';
      ctx.fillText(handle, 540, 1660);
      const blob = await new Promise(resolve =>
        canvas.toBlob(resolve, 'image/png')
      );
      if (token !== sequence) return;
      if (!blob) throw new Error();
      fileUrl = URL.createObjectURL(blob);
      download.href = fileUrl;
      download.removeAttribute('aria-disabled');
      sharedFile = new File([blob], filename(c), {
        type: 'image/png'
      });
    } catch (_) {
      if (token === sequence) {
        setStatus('Görsel hazırlanamadı. Kart bağlantısını paylaşabilirsin.');
      }
    } finally {
      if (token === sequence) {
        share.disabled = false;
        share.removeAttribute('aria-busy');
      }
    }
  }

  function reveal(c, animate = true) {
    current = c;
    sharedFile = null;
    share.disabled = true;
    share.setAttribute('aria-busy', 'true');
    const token = ++sequence;
    $('card-name').textContent = c.name;
    const image = $('card-illustration');
    image.alt = c.art;
    image.src = 'assets/kartlar/' + c.id + '-resim.png';
    $('card-quote').textContent = '“' + c.quote + '”';
    $('card-question').textContent = c.question;
    card.style.setProperty('--card-bg', c.theme);
    card.style.setProperty('--card-accent', c.accent);
    if (fileUrl) URL.revokeObjectURL(fileUrl);
    fileUrl = null;
    download.removeAttribute('href');
    download.setAttribute('aria-disabled', 'true');
    download.download = filename(c);
    back.hidden = true;
    card.hidden = false;
    $('card-actions').hidden = false;
    $('share-fallback').hidden = true;
    draw.textContent = 'Başka bir eşek seç';
    setStatus('');
    card.classList.remove('card-reveal');
    if (animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      void card.offsetWidth;
      card.classList.add('card-reveal');
    }
    prepareFile(c, token);
    saveDeck();
  }

  draw.addEventListener('click', () => {
    if (!deck.length) deck = shuffledDeck(current?.id);
    reveal(deck.shift());
  });

  async function shareCard() {
    if (!current) return;
    const c = current;
    const url = linkFor(c);
    const file = sharedFile;
    try {
      if (navigator.share) {
        if (file && navigator.canShare?.({files:[file]})) {
          await navigator.share({
            files:[file],
            title:c.name,
            text:'Çemberimdeki Vahşi Eşekler — Deniz Mukaddes Türet · ' + handle
          });
          setStatus('Kart paylaşım menüsüne gönderildi.');
          return;
        }
        await navigator.share({
          title:c.name,
          text:c.question + ' · ' + handle,
          url
        });
        return;
      }
    } catch (e) {
      if (e.name === 'AbortError') return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setStatus('Kart bağlantısı kopyalandı.');
      return;
    } catch (_) {}
    $('share-fallback').hidden = false;
    $('share-link').value = url;
    $('share-link').focus();
    $('share-link').select();
    setStatus('Kart bağlantısını kopyalayabilirsin.');
  }

  share.addEventListener('click', shareCard);

  download.addEventListener('click', () => {
    if (download.hasAttribute('href')) {
      setStatus('Kartın indirmeye hazır.');
    }
  });

  function openSharedCard() {
    const prefix = '#esek-karti-';
    if (!location.hash.startsWith(prefix)) return;
    let id;
    try {
      id = decodeURIComponent(location.hash.slice(prefix.length));
    } catch (_) { return; }
    const c = cards.find(item => item.id === id);
    if (!c) return;
    deck = shuffledDeck().filter(item => item.id !== id);
    reveal(c, false);
    requestAnimationFrame(() =>
      $('esek-kartlari').scrollIntoView({block:'start'})
    );
  }

  if (location.hash.startsWith('#esek-karti-')) {
    openSharedCard();
  } else {
    restoreDeck();
  }

  addEventListener('hashchange', openSharedCard);
})();
