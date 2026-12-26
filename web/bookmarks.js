// Mods from GameBanana to install later or again. A bookmark stays until the user takes it away,
// whether the mod is installed or not.
import { $, api, el, icon } from "./ui.js";
import { isOwn, modID } from "./updates.js";
import { guard, renderPane, state, toast } from "./app.js";
import { refillSaved, showSaved } from "./browse.js";

let list = [];
export const learnBookmarks = (l) => { list = l; };
export const bookmarks = () => list.map((x) => x.card);
// m is an installed mod, or a card or page from the site.
const pageOf = (m) => ("key" in m ? modID(m.url) : m.id);
export const isBookmarked = (m) => { const id = pageOf(m); return list.some((x) => x.card.id === id); };

export async function setBookmark(m, on) {
  const before = list, id = pageOf(m), c = "key" in m ? { id, name: m.name, author: m.author, category: m.category, updated: 0 } : m;
  list = on ? [{ time: new Date().toISOString(), card: c }, ...before] : before.filter((x) => x.card.id !== id);
  redraw();
  try { await api("bookmarks", { mod: id, on }); list = await api("bookmarks"); } catch (e) { list = before; throw e; } finally { redraw(); }
  toast(m.name + (on ? " is bookmarked." : " is no longer bookmarked."), on ? { label: "Show", run: guard(showSaved) } : { label: "Undo", run: guard(() => setBookmark(m, true)) });
}

function look(b) {
  const on = isBookmarked(b.mod), text = $("span", b);
  b.setAttribute("aria-pressed", String(on));
  b.title = on ? "Bookmarked. Click to take it off the list" : "Bookmark it to install it later or again";
  b.ariaLabel = b.mod.name + " is bookmarked";
  if (text) text.textContent = on ? "Bookmarked" : "Add to bookmarks";
}
// The bookmark of a mod, on its card or with words on its page. The user's own mods have
// no page to install them from again.
export function bookmark(m, big) {
  if ("key" in m && isOwn(m)) return null;
  const b = el("button", { class: big ? "bookmark with" : "bookmark", onclick: guard(() => setBookmark(m, !isBookmarked(m))) }, icon("bookmark"), big ? el("span") : null);
  b.mod = m;
  look(b);
  return b;
}
export function lookAgain() { document.querySelectorAll(".bookmark").forEach(look); }
function redraw() {
  if (state.view === "browse") renderPane();
  refillSaved();
  lookAgain();
}

// Pictures, names and dates may have changed on the site since.
export async function renewBookmarks() {
  if (!list.length) return;
  const before = list, now = await api("bookmarks/renew").catch(() => null);
  if (!now || list !== before || JSON.stringify(now) === JSON.stringify(list)) return;
  list = now;
  refillSaved();
}
