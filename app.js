// ===== Saving data in the browser =====
const load = (key, fallback) => JSON.parse(localStorage.getItem(key)) ?? fallback;
const save = (key, value) => localStorage.setItem(key, JSON.stringify(value));
let user = load("user", null);
const mine = name => (user ? load(`${name}:${user}`, []) : []);
const store = (name, value) => save(`${name}:${user}`, value);
const $ = selector => document.querySelector(selector);
const nameOf = a => a.title.english || a.title.romaji;
const modal = $("#modal");

// Returns true if logged in, otherwise sends the visitor to the login page
function needLogin() {
  if (user) return false;
  modal.close();
  location.hash = "login";
  return true;
}

// ===== Watchlist and continue watching =====
function toggleWatchlist(anime) {
  if (needLogin()) return;
  const list = mine("watchlist");
  const exists = list.some(a => a.id === anime.id);
  store("watchlist", exists ? list.filter(a => a.id !== anime.id) : [...list, anime]);
  refresh();
}

// Pretend to play: each click adds 25% progress
function watch(anime) {
  if (needLogin()) return;
  const list = mine("progress");
  const old = list.find(item => item.anime.id === anime.id);
  const progress = old && old.progress < 100 ? old.progress + 25 : 25;
  store("progress", [{ anime, progress }, ...list.filter(item => item !== old)]);
  refresh();
}

// ===== Details modal =====
function button(text, action) {
  const b = el("button", "", text);
  b.addEventListener("click", action);
  return b;
}

function openDetails(anime) {
  const saved = mine("watchlist").some(a => a.id === anime.id);
  const img = document.createElement("img");
  img.src = anime.coverImage.large;
  img.alt = "";
  const info = el("div", "");
  info.append(
    el("h2", "", nameOf(anime)),
    el("p", "tags", [anime.format, anime.seasonYear, anime.episodes && `${anime.episodes} episodes`,
      anime.averageScore && `★ ${anime.averageScore / 10}`].filter(Boolean).join(" | ")),
    el("p", "", anime.genres.join(", ")),
    el("p", "bio", clean(anime.description).replace(/<[^>]+>/g, "")),
    button("▶ Watch", () => { watch(anime); if (user) modal.close(); }),
    button(saved ? "Remove from watchlist" : "Add to watchlist",
      () => { toggleWatchlist(anime); if (user) openDetails(anime); }),
    button("Close", () => modal.close())
  );
  modal.replaceChildren(img, info);
  if (!modal.open) modal.showModal();
}

$("#hero-watch").addEventListener("click", () => watch(slides[current].anime));
$("#hero-more").addEventListener("click", () => openDetails(slides[current].anime));

// ===== Draw the saved lists =====
function fill(selector, cards, emptyText) {
  $(selector).replaceChildren(...(cards.length ? cards : [el("p", "empty", emptyText)]));
}

function refresh() {
  const progress = mine("progress");
  const watchlist = mine("watchlist");

  fill("#continue", progress.filter(item => item.progress < 100).map(item => {
    const card = makeCard(item.anime);
    const bar = document.createElement("progress");
    bar.max = 100;
    bar.value = item.progress;
    card.append(bar);
    return card;
  }), user ? "Press Watch on any anime to see it here." : "Log in to track what you watch.");

  fill("#watchlist", watchlist.map(makeCard), "Nothing saved yet. Open an anime and add it.");

  // dashboard numbers
  const count = {};
  [...watchlist, ...progress.map(item => item.anime)]
    .flatMap(a => a.genres)
    .forEach(g => (count[g] = (count[g] || 0) + 1));
  const favourite = Object.keys(count).sort((a, b) => count[b] - count[a])[0] || "None yet";

  $("#stats").replaceChildren(...[
    [watchlist.length, "In watchlist"],
    [progress.filter(i => i.progress < 100).length, "Watching"],
    [progress.filter(i => i.progress === 100).length, "Completed"],
    [favourite, "Favourite genre"]
  ].map(([value, label]) => {
    const box = el("div", "stat");
    box.append(el("strong", "", value), el("span", "", label));
    return box;
  }));

  const name = user ? user.split("@")[0] : "";
  $("#hello").textContent = name ? `Hi, ${name}!` : "Dashboard";
  $("#login-link span").textContent = name || "Login";
}

// ===== Login and sign-up (frontend demo, not real security) =====
async function hashText(text) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, "0")).join("");
}

$("#auth").addEventListener("submit", async event => {
  event.preventDefault();
  const email = event.target.elements.email.value.trim().toLowerCase();
  const password = event.target.elements.password.value;
  const error = text => ($("#auth-error").textContent = text);
  if (!/^\S+@\S+\.\S+$/.test(email)) return error("Enter a valid email.");
  if (password.length < 6) return error("Password needs 6 or more characters.");

  const users = load("users", {});
  const hashed = await hashText(password);
  if (location.hash === "#signup") {
    if (users[email]) return error("That account exists. Please log in.");
    save("users", { ...users, [email]: hashed });
  } else if (users[email] !== hashed) {
    return error("Wrong email or password.");
  }
  user = email;
  save("user", user);
  event.target.reset();
  location.hash = "home";
});

// ===== Router =====
let charactersLoaded = false;
function route() {
  let page = location.hash.slice(1) || "home";
  if (page === "logout") {
    user = null;
    save("user", null);
    location.hash = "home";
    return;
  }
  if (["watchlist", "dashboard"].includes(page) && needLogin()) return;

  const signup = page === "signup";
  if (signup) page = "login";
  if (!["home", "characters", "watchlist", "dashboard", "login"].includes(page)) page = "error";
  document.querySelectorAll("[data-view]").forEach(s => (s.hidden = s.dataset.view !== page));

  $("#auth-title").textContent = $("#auth-button").textContent = signup ? "Sign up" : "Log in";
  $("#auth-switch").textContent = signup ? "I already have an account" : "Create an account";
  $("#auth-switch").href = signup ? "#login" : "#signup";
  $("#auth-error").textContent = "";

  if (page === "characters" && !charactersLoaded) {
    charactersLoaded = true;
    loadCharacters("Chainsaw Man");
  }
  modal.close();
  refresh();
  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", route);
route();

// ===== Falling petals =====
for (let i = 0; i < 14; i++) {
  const petal = el("span", "petal");
  petal.style.left = `${Math.random() * 100}%`;
  petal.style.animationDelay = `${-Math.random() * 12}s`;
  document.body.append(petal);
}
