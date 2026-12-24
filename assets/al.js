/* Alana Lewis site (p1.html / p2.html), from Agatha's ag.js.
   [data-in]        gets .in the first time it is 15% on screen.
   a[data-lb]       opens its href in the lightbox; arrows / keys / swipes cycle through the page's data-lb links.
   [data-speed]     drifts with scroll (translateY = speed × distance from the viewport centre), desktop only.
   .player + [data-play]  clip picker: a button with data-play="<mp4 path>" loads that clip
                    into the player (poster + Play until clicked, then an inline <video>) and marks itself "Now playing".
   [data-hscroll]   a tall section whose sticky child's .track slides sideways as you scroll through it (desktop). */
(() => {
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wide = matchMedia('(min-width: 901px)');

  /* ---- In view ---- */
  const els = $$('[data-in]');
  if (still || !('IntersectionObserver' in window)) els.forEach(e => e.classList.add('in'));
  else {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: .15 });
    els.forEach(e => io.observe(e));
  }

  /* ---- Film player ---- */
  $$('.player').forEach(player => {
    const scope = player.closest('section') || document;
    const btns = $$('[data-play]', scope);
    const frame = player.querySelector('.player-frame');
    const label = player.querySelector('.player-now');
    // the reel's src, poster and data-dur (seconds) sit on the button itself so the client editor can swap them
    btns.forEach(b => {
      const d = +b.dataset.dur || 0, len = scope.querySelector('.len');
      Object.assign(b.dataset, { play: b.getAttribute('src'), poster: b.getAttribute('poster'),
        title: `${scope.querySelector('h2').textContent.trim()} · ${Math.floor(d / 60)}:${String(d % 60).padStart(2, '0')}` });
      if (len && d) len.textContent = d < 60 ? `${d} sec` : `${Math.floor(d / 60)} min${d % 60 ? ' ' + d % 60 : ''}`;
    });
    const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    const load = (b, auto) => {
      btns.forEach(x => { x.classList.toggle('on', auto && x === b); x.setAttribute('aria-pressed', auto && x === b); });
      if (label) label.textContent = b.dataset.title;
      if (!auto) { // poster + play button until someone presses play
        frame.innerHTML = `<button class="player-start" aria-label="Play ${esc(b.dataset.title)}"><img src="${b.dataset.poster}" alt="" loading="lazy"><span class="player-btn"><i></i>Play</span></button>`;
        frame.querySelector('button').addEventListener('click', () => load(b, true));
        return;
      }
      // Custom controls: Firefox clips its native bar on a narrow vertical video.
      frame.innerHTML = `<video src="${b.dataset.play}" poster="${b.dataset.poster}" autoplay playsinline preload="auto"></video>`
        + `<div class="vc"><button class="vc-pp" aria-label="Pause"><i></i></button><span class="vc-bar"><span class="vc-fill"></span></span>`
        + `<button class="vc-snd" aria-label="Mute">Sound on</button></div>`;
      const v = frame.querySelector('video'), pp = frame.querySelector('.vc-pp'), bar = frame.querySelector('.vc-bar'),
        fill = frame.querySelector('.vc-fill'), snd = frame.querySelector('.vc-snd');
      const sync = () => { frame.classList.toggle('paused', v.paused); pp.setAttribute('aria-label', v.paused ? 'Play' : 'Pause'); };
      const toggle = () => { v.paused ? v.play() : v.pause(); };
      v.addEventListener('click', toggle); pp.addEventListener('click', toggle);
      v.addEventListener('play', sync); v.addEventListener('pause', sync);
      v.addEventListener('timeupdate', () => { fill.style.transform = `scaleX(${v.duration ? v.currentTime / v.duration : 0})`; });
      bar.addEventListener('click', e => { const r = bar.getBoundingClientRect(); if (v.duration) v.currentTime = (e.clientX - r.left) / r.width * v.duration; });
      snd.addEventListener('click', () => { v.muted = !v.muted; snd.textContent = v.muted ? 'Sound off' : 'Sound on'; snd.setAttribute('aria-label', v.muted ? 'Unmute' : 'Mute'); });
      sync();
    };
    btns.forEach(b => b.addEventListener('click', () => {
      load(b, true);
      const r = player.getBoundingClientRect();
      if (r.top < 0 || r.bottom > innerHeight) player.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
    }));
    if (btns[0]) load(btns[0], false);
  });

  /* ---- Lightbox ---- */
  const links = $$('a[data-lb]');
  if (links.length) {
    const box = document.createElement('div');
    box.className = 'lb'; box.hidden = true;
    box.innerHTML = '<button class="lb-x" aria-label="Close">&times;</button><button class="lb-p" aria-label="Previous">&#8249;</button>'
      + '<img alt=""><button class="lb-n" aria-label="Next">&#8250;</button>';
    document.body.append(box);
    const img = box.querySelector('img'); let i = 0;
    const show = n => { i = (n + links.length) % links.length; img.src = links[i].href; img.alt = links[i].querySelector('img')?.alt || ''; };
    const close = () => { box.hidden = true; document.documentElement.style.overflow = ''; };
    links.forEach((a, n) => a.addEventListener('click', e => {
      e.preventDefault(); show(n); box.hidden = false; document.documentElement.style.overflow = 'hidden';
    }));
    box.addEventListener('click', e => { if (e.target === box || e.target.classList.contains('lb-x')) close(); });
    box.querySelector('.lb-p').addEventListener('click', () => show(i - 1));
    box.querySelector('.lb-n').addEventListener('click', () => show(i + 1));
    addEventListener('keydown', e => {
      if (box.hidden) return;
      if (e.key === 'Escape') close(); else if (e.key === 'ArrowLeft') show(i - 1); else if (e.key === 'ArrowRight') show(i + 1);
    });
    let x0 = null;
    box.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', e => {
      if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) show(i + (dx < 0 ? 1 : -1));
    });
  }

  /* ---- Scroll: parallax + sideways strip ---- */
  const drift = $$('[data-speed]');
  const hs = $$('[data-hscroll]');
  if ((drift.length || hs.length) && !still) {
    let ticking = false;
    const run = () => {
      ticking = false;
      const mid = innerHeight / 2;
      drift.forEach(el => {
        if (!wide.matches) { el.style.transform = ''; return; }
        const r = el.parentElement.getBoundingClientRect();
        const d = (r.top + r.height / 2) - mid;
        el.style.transform = `translate3d(0, ${(-d * +el.dataset.speed).toFixed(1)}px, 0)`;
      });
      hs.forEach(sec => {
        const track = sec.querySelector('.track');
        if (!wide.matches) { track.style.transform = ''; return; }
        const r = sec.getBoundingClientRect();
        const run = sec.offsetHeight - innerHeight;
        const p = Math.min(1, Math.max(0, -r.top / Math.max(1, run)));
        const max = track.scrollWidth - track.parentElement.clientWidth;
        track.style.transform = `translate3d(${(-p * Math.max(0, max)).toFixed(1)}px, 0, 0)`;
      });
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(run); } }, { passive: true });
    addEventListener('resize', run); run();
  }
})();
