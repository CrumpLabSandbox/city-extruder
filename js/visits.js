// Visit counting through GoatCounter (https://www.goatcounter.com), a cookie-free counter.
// No third-party script is loaded: each count is one small request made here, carrying only a fixed page or event
// name, a fixed title, the referring site's host name and the screen width. The address bar's query string
// (which can hold a room code) is never sent. Nothing is counted on localhost, inside a frame, or for a browser
// that asks not to be tracked.
// New city and Style reload the page, so what has been counted is remembered for the tab's session:
// a visit is one tab session, however many cities it goes through.

export const GOAT = 'city-extruder'; // the GoatCounter site code: "abc" for https://abc.goatcounter.com. Empty = counting is off.

export const PAGE = '/';            // the screensaver itself
export const STATS_PAGE = '/stats'; // the stats page
// which style was on screen, counted once per visit each
export const STYLE_EVENTS = [
  ['style-tokyo', 'Tokyo · ink'],
  ['style-tokyo-night', 'Tokyo · night'],
  ['style-nyc', 'New York · deco'],
  ['style-nyc-night', 'New York · night'],
];
// things people do, counted at most once per visit each
export const EVENTS = [
  ['new-city', 'Asked for a new city'],
  ['style-switch', 'Switched style'],
  ['variety', 'Changed variety'],
  ['speed', 'Changed the speed'],
  ['pause', 'Paused'],
  ['fullscreen', 'Went fullscreen'],
  ['hands-room', 'Joined an Invisible Hands room'],
];
const TITLES = new Map([[PAGE, 'City Extruder'], [STATS_PAGE, 'City Extruder stats'], ...STYLE_EVENTS, ...EVENTS]);

export const base = () => (GOAT ? `https://${GOAT}.goatcounter.com` : '');

function allowed() {
  if (!/^[a-z0-9][a-z0-9-]{0,62}$/.test(GOAT)) return false;
  if (navigator.doNotTrack === '1' || navigator.globalPrivacyControl) return false;
  if (/(^localhost$|\.localhost$|^127\.|^10\.|^192\.168\.|^0\.0\.0\.0$|^\[::1\]$)/.test(location.hostname) || location.protocol === 'file:') return false;
  try { if (window.top !== window) return false; } catch { return false; }
  return document.visibilityState !== 'prerender';
}

const KEY = 'cityExtruderCounted';
let done = new Set();
try { done = new Set(JSON.parse(sessionStorage.getItem(KEY) || '[]')); } catch {}
const first = (name) => {
  if (done.has(name)) return false;
  done.add(name); try { sessionStorage.setItem(KEY, JSON.stringify([...done])); } catch {}
  return true;
};

function send(path, event) {
  if (!allowed()) return;
  let ref = '';
  try { const u = new URL(document.referrer); if (u.host !== location.host) ref = u.host; } catch {}
  const q = new URLSearchParams({ p: path, t: TITLES.get(path), r: ref, s: String(screen.width || 0), rnd: Math.random().toString(36).slice(2, 7) });
  if (event) q.set('e', 'true');
  const url = `${base()}/count?${q}`;
  try { if (navigator.sendBeacon?.(url)) return; } catch {}
  new Image().src = url;
}

export function countPage(path = PAGE) { if (TITLES.has(path) && first(path)) send(path, false); }
export function countEvent(name) { if (TITLES.has(name) && name !== PAGE && name !== STATS_PAGE && first(name)) send(name, true); }
