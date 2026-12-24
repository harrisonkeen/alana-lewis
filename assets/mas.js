/* Balanced photo columns with an even bottom edge (round 5, 2026-12-18: "even out the bottom of the stills section").
   <div class="mas" data-mas style="--cols: 4"> holding <a style="--ar: 1179/809" …><img></a> items (--ar = width/height).
   --cols comes from CSS (media queries change it). Items are split into columns so the column heights come out as close
   as possible (largest first into the shortest column, then pairwise swaps/moves while they narrow the spread); inside a
   column the page order is kept. CSS then lets every item in a shorter column grow a little (flex-grow) so all columns end
   on one line; images crop by object-fit: cover.
   Round 9 (2026-12-20): an item with data-span="2" sits across the first two columns in grid row 1; those columns start
   that much lower (row 2), the others run from the top beside it (rows 1-2), and the CSS rows (auto 1fr) keep every foot level. */
(() => {
  const ratio = it => { const [w, h] = (it.style.getPropertyValue('--ar') || '4/5').split('/').map(Number); return h / w; };
  document.querySelectorAll('[data-mas]').forEach(box => {
    const all = [...box.children], wide = all.find(el => el.dataset.span);
    const items = all.filter(el => el !== wide).map((el, i) => ({ el, i, r: ratio(el) }));
    if (wide) box.classList.add('has-wide');
    let key = '';
    const lay = () => {
      const cs = getComputedStyle(box), n = parseInt(cs.getPropertyValue('--cols'), 10) || 3;
      const gap = parseFloat(cs.columnGap) || 0, colW = (box.clientWidth - gap * (n - 1)) / n || 1, g = gap / colW;
      if (key === n + ':' + g.toFixed(2)) return; key = n + ':' + g.toFixed(2);
      const cols = Array.from({ length: n }, () => []);
      const span = wide ? Math.min(n, parseInt(wide.dataset.span, 10) || 2) : 0;
      // the spanning photo's height in column widths, plus the row gap under it, weighs on the first `span` columns
      const head = span ? (span + (span - 1) * g) * ratio(wide) + g : 0;
      cols.forEach((c, k) => { c.head = k < span ? head : 0; });
      const load = c => c.head + c.reduce((s, it) => s + it.r, 0) + Math.max(0, c.length - 1) * g;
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
      // columns in order of their first photo (the ones under the spanning photo stay first), photos in page order
      const first = c => (c[0] ? c[0].i : 99);
      cols.forEach(c => c.sort((a, b) => a.i - b.i));
      const under = cols.slice(0, span).sort((a, b) => first(a) - first(b)), beside = cols.slice(span).sort((a, b) => first(a) - first(b));
      const els = [...under, ...beside].map((c, k) => {
        const el = document.createElement('div'); el.className = 'mcol'; el.append(...c.map(it => it.el));
        if (span) el.style.gridRow = k < span ? '2' : '1 / span 2';
        if (span) el.style.gridColumn = String(k + 1);
        return el;
      });
      box.replaceChildren(...(wide ? [wide] : []), ...els);
    };
    lay(); addEventListener('resize', lay);
  });
})();
