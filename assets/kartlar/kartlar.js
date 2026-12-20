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
  download.addEventListener('click', () => download.hasAttribute('href') && setStatus('1080 × 1920 PNG dosyası indirme için hazır.'));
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
