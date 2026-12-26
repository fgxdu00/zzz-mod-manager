// Mods from GameBanana that the user wants to install later. Installing one takes it off the list.
import { $, api, el, icon } from "./ui.js";
import { guard, renderPane, state, toast } from "./app.js";
import { installed, refillSaved, showSaved } from "./browse.js";

let list = [];
export const learnBookmarks = (l) => { list = l; };
export const bookmarks = () => list.map((x) => x.card);
const isBookmarked = (id) => list.some((x) => x.card.id === id);

// c is a card from the site or the page of a mod.
async function setBookmark(c, on) {
  const before = list;
  list = on ? [{ time: new Date().toISOString(), card: c }, ...before] : before.filter((x) => x.card.id !== c.id);
  redraw();
  try { await api("bookmarks", { mod: c.id, on }); list = await api("bookmarks"); } catch (e) { list = before; throw e; } finally { redraw(); }
  toast(c.name + (on ? " is bookmarked." : " is no longer bookmarked."), on ? { label: "Show", run: guard(showSaved) } : { label: "Undo", run: guard(() => setBookmark(c, true)) });
}

function look(b) {
  const on = isBookmarked(b.mod.id), text = $("span", b);
  b.setAttribute("aria-pressed", String(on));
  b.title = on ? "Bookmarked. Click to take it off the list" : "Bookmark it to install it later";
  b.ariaLabel = b.mod.name + " is bookmarked";
  if (text) text.textContent = on ? "Bookmarked" : "Bookmark for later";
}
// The bookmark of a mod, on its card or with words on its page. An installed mod needs none.
export function bookmark(c, big) {
  if (installed(c.id).length && !isBookmarked(c.id)) return null;
  const b = el("button", { class: big ? "bookmark with" : "bookmark", onclick: guard(() => setBookmark(c, !isBookmarked(c.id))) }, icon("bookmark"), big ? el("span") : null);
  b.mod = c;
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
