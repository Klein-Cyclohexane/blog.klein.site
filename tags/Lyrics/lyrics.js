import { genres } from "./tracks.js";

const years = document.querySelector(".lyrics-years");
const layout = document.querySelector(".lyrics-layout");
const entry = document.querySelector(".lyrics-entry");
const meta = document.querySelector(".lyrics-meta");
const list = document.querySelector(".lyrics-list ol");
const narrow = window.matchMedia("(max-width: 720px)");
let currentYear;

function element(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
}

function link(text, href) {
  const a = element("a", "", text);
  a.href = href;
  return a;
}

function localLink(year, track) {
  const params = new URLSearchParams({genre: year.id});
  if (track) params.set("track", track.id);
  return link(track ? "" : year.title, "?" + params);
}

function netease(label, type, id) {
  const a = link(label + " ↗", "https://music.163.com/" + type + "?id=" + id);
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  return a;
}

function art(track, large = false) {
  const cover = element("span", "track-art");
  const image = new Image();
  image.alt = large ? track.alt || track.album + " cover" : "";
  image.referrerPolicy = "no-referrer";
  image.decoding = "async";
  image.onerror = () => { cover.textContent = track.title.slice(0, 1); };
  image.src = track.image + (track.image.includes(".music.126.net/") ?
    (large ? "?param=720y720" : "?param=120y120") : "");
  cover.append(image);
  return cover;
}

function duration(tracks) {
  let seconds = 0;
  for (const track of tracks) {
    if (!track.duration) return "";
    const [m,s] = track.duration.split(":").map(Number);
    seconds += 60 * m + s;
  }
  return " · " + Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}

function showList(year) {
  const count = year.tracks.length;
  meta.replaceChildren(element("span", "", count + (count === 1 ? " track" : " tracks") + duration(year.tracks)));
  if (year.playlistId) meta.append(netease("NetEase playlist", "playlist", year.playlistId));
  list.replaceChildren();
  year.tracks.forEach((track, i) => {
    const a = localLink(year, track);
    const title = element("span", "track-title", track.title);
    const info = element("span", "track-info");
    info.append(title, element("span", "track-artist", track.artist || track.caption));
    a.append(element("span", "track-number", String(i+1).padStart(2, "0")),
      art(track), info, element("span", "track-time", track.duration));
    const row = document.createElement("li");
    row.append(a);
    list.append(row);
  });
  for (const a of years.children) {
    if (a.textContent === year.title) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  currentYear = year;
}

function showTrack(year, track) {
  const info = element("div", "track-detail");
  const heading = element("h2", "", track.title);
  heading.tabIndex = -1;
  info.append(heading, element("p", "artist", track.artist || track.caption));
  if (track.album && track.album !== track.title) info.append(element("p", "album", track.album));
  if (track.songId) info.append(netease("Open in NetEase", "song", track.songId));
  entry.replaceChildren(art(track, true), info);
  if (track.excerpt) {
    const excerpt = element("blockquote", "", track.excerpt);
    if (track.source) excerpt.cite = track.source;
    entry.append(excerpt);
  }
  if (track.note) entry.append(element("p", "track-note", track.note));
  for (const [i, li] of Array.from(list.children).entries()) {
    if (year.tracks[i] === track) li.firstElementChild.setAttribute("aria-current", "true");
    else li.firstElementChild.removeAttribute("aria-current");
  }
}

function render(jump = false) {
  const params = new URLSearchParams(location.search);
  const year = genres.find(item => item.id === (params.get("genre") ?? genres[0].id));
  const id = params.get("track");
  const track = year && (id === null ? year.tracks[0]
    : year.tracks.find(item => item.id === id || item.songId === id));
  if (!track) {
    entry.replaceChildren(link("Track unavailable. Back to Lyrics →", "./"));
    list.replaceChildren();
    meta.replaceChildren();
    currentYear = null;
    return;
  }
  document.title = (params.has("track") ? track.title + " · " : "") + "Lyrics · Klein’s Blog";
  if (currentYear !== year) showList(year);
  showTrack(year, track);
  if (jump && narrow.matches) {
    entry.querySelector("h2").focus({preventScroll: true});
    layout.scrollIntoView({block: "start"});
  }
}

for (const year of genres) years.append(localLink(year));
function select(event) {
  const a = event.target.closest("a");
  if (!a || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
  event.preventDefault();
  if (location.href !== a.href) history.pushState(null, "", a.href);
  render(event.currentTarget === list);
}
years.addEventListener("click", select);
list.addEventListener("click", select);
window.addEventListener("popstate", () => render());
render();
