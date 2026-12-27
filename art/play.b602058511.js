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

// The page around a game: one sound button, the counts, and Josh.
const id = document.getElementById('stage').dataset.id, frame = document.getElementById('game'), sound = document.getElementById('sound');
tell({ kind: 'open', game: id });

let going = false;
addEventListener('message', e => {
  if (e.source !== frame.contentWindow || e.origin !== location.origin || e.data?.game !== id) return;
  if (e.data.type === 'seat-game-start') { going = true; tell({ kind: 'start', game: id }); }
  if (e.data.type === 'seat-game-over' && going) { going = false; tell({ kind: 'finish', game: id }); }
  if (e.data.type === 'seat-game-josh') { const f = seat.get('seat-josh') ?? []; if (!f.includes(id)) seat.set('seat-josh', [...f, id]); }
});

// The game has its own sound button. Ours presses it and follows it, and the game's is hidden so there is only one.
function wire() {
  const d = frame.contentDocument, b = d?.getElementById('mute'); if (!b) return;
  b.style.display = 'none'; const p = d.getElementById('pause'); if (p) p.style.right = '8px';
  const show = () => { const off = b.getAttribute('aria-pressed') === 'true'; sound.setAttribute('aria-pressed', off); sound.setAttribute('aria-label', off ? 'Turn sound on' : 'Mute sound'); };
  new frame.contentWindow.MutationObserver(show).observe(b, { attributes: true }); show();
  sound.onclick = () => { b.click(); frame.focus(); };
  frame.focus(); d.querySelector('.kgo')?.focus({ preventScroll: true });
}
if (frame.contentDocument?.readyState === 'complete' && frame.contentWindow.location.href !== 'about:blank') wire();
frame.addEventListener('load', wire);
