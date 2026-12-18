/* Balanced photo columns with an even bottom edge (round 5, 2026-12-18: "even out the bottom of the stills section").
   <div class="mas" data-mas style="--cols: 4"> holding <a style="--ar: 1179/809" …><img></a> items (--ar = width/height).
   --cols comes from CSS (media queries change it). Items are split into columns so the column heights come out as close
   as possible (largest first into the shortest column, then pairwise swaps/moves while they narrow the spread); inside a
   column the page order is kept. CSS then lets every item in a shorter column grow a little (flex-grow) so all columns end
   on one line; images crop by object-fit: cover. */
(() => {
  const ratio = it => { const [w, h] = (it.style.getPropertyValue('--ar') || '4/5').split('/').map(Number); return h / w; };
  document.querySelectorAll('[data-mas]').forEach(box => {
    const items = [...box.children].map((el, i) => ({ el, i, r: ratio(el) }));
    let key = '';
    const lay = () => {
      const cs = getComputedStyle(box), n = parseInt(cs.getPropertyValue('--cols'), 10) || 3;
      const gap = parseFloat(cs.columnGap) || 0, colW = (box.clientWidth - gap * (n - 1)) / n || 1, g = gap / colW;
      if (key === n + ':' + g.toFixed(2)) return; key = n + ':' + g.toFixed(2);
      const cols = Array.from({ length: n }, () => []);
      const load = c => c.reduce((s, it) => s + it.r, 0) + Math.max(0, c.length - 1) * g;
      [...items].sort((a, b) => b.r - a.r).forEach(it => cols.reduce((a, b) => (load(b) < load(a) ? b : a)).push(it));
      const spread = () => { const l = cols.map(load); return Math.max(...l) - Math.min(...l); };
      for (let pass = 0, better = true; better && pass < 60; pass++) {
        better = false;
        for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
          if (a === b) continue;
          for (let x = 0; x < cols[a].length; x++) {
            const s0 = spread();
            if (cols[a].length > 1) { const it = cols[a].splice(x, 1)[0]; cols[b].push(it); if (spread() < s0 - 1e-6) { better = true; break; } cols[b].pop(); cols[a].splice(x, 0, it); }
            for (let y = 0; y < cols[b].length; y++) {
              [cols[a][x], cols[b][y]] = [cols[b][y], cols[a][x]];
              if (spread() < s0 - 1e-6) { better = true; break; }
              [cols[a][x], cols[b][y]] = [cols[b][y], cols[a][x]];
            }
            if (better) break;
          }
          if (better) break;
        }
      }
      // columns in order of their first photo, photos in page order
      cols.forEach(c => c.sort((a, b) => a.i - b.i)); cols.sort((a, b) => (a[0] ? a[0].i : 99) - (b[0] ? b[0].i : 99));
      box.replaceChildren(...cols.map(c => { const el = document.createElement('div'); el.className = 'mcol'; el.append(...c.map(it => it.el)); return el; }));
    };
    lay(); addEventListener('resize', lay);
  });
})();
