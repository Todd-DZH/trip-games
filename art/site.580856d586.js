// The counter. It tells the server that something happened, and never who did it: there is no ID anywhere in here.
const seat = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return localStorage.getItem(k) !== null; } catch { return false; } },
};
function tell() {}   // nothing is counted on this copy
// One visit = one browser tab, until it's closed. "First today / this week / this month" is worked out here from the date of the last visit, which stays here.
function visit() {
  if (seat.get('seat-nocount')) return;
  try { if (sessionStorage.getItem('seat-visit')) return; sessionStorage.setItem('seat-visit', '1'); } catch { return; }
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const sunday = d => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() - t.getUTCDay()); return t.toISOString().slice(0, 10); };
  const last = seat.get('seat-last'), first = [];
  if (last !== today) {
    // A browser that won't remember anything would look new on every visit, so it isn't counted as a device at all.
    if (seat.set('seat-last', today)) { first.push('day'); if (!last || sunday(last) !== sunday(today)) first.push('week'); if (!last || last.slice(0, 7) !== today.slice(0, 7)) first.push('month'); }
  }
  let from = ''; try { const u = new URL(document.referrer); if (u.host !== location.host) from = u.hostname; } catch {}
  tell({ kind: 'visit', first, device: matchMedia('(pointer: coarse)').matches ? 'phone' : 'computer', from });
}

// The front page and the privacy page.
const $ = id => document.getElementById(id);
const lucky = $('lucky');
if (lucky) lucky.onclick = () => { const ids = lucky.dataset.games.split(' '); location.href = `/trip-games/play/${ids[Math.floor(Math.random() * ids.length)]}/`; };

function mine() {
  const found = seat.get('seat-josh') ?? [];
  for (const h of document.querySelectorAll('[data-josh]')) h.hidden = !found.includes(h.dataset.josh);
  const c = $('joshCount'); if (c && found.length) c.textContent = found.length >= +c.dataset.of ? `You found him in all ${c.dataset.of}. He's impressed.` : `Found in ${found.length} of ${c.dataset.of}.`;
  for (const b of document.querySelectorAll('[data-best]')) { const n = seat.get('seat-best-' + b.dataset.best); b.hidden = !(n > 0); if (n > 0) b.textContent = `Your best: ${b.dataset.unit === 'money' ? '₪' : ''}${n.toLocaleString('en-US')}`; }
}
mine(); addEventListener('pageshow', mine);

const forget = $('forget');
if (forget) forget.onclick = () => {
  const off = seat.get('seat-nocount');
  try { for (const k of Object.keys(localStorage)) if (k.startsWith('seat-')) localStorage.removeItem(k); } catch {}
  if (off) seat.set('seat-nocount', true);
  $('forgot').textContent = 'Done. This device remembers nothing.';
};
const no = $('nocount');
if (no) {
  const show = () => { const off = !!seat.get('seat-nocount'); no.setAttribute('aria-pressed', off); no.textContent = off ? 'Count this device again' : "Don't count this device"; $('nocountSay').textContent = off ? "This device isn't counted." : ''; };
  no.onclick = () => { if (seat.get('seat-nocount')) { try { localStorage.removeItem('seat-nocount'); } catch {} } else seat.set('seat-nocount', true); show(); };
  show();
}
