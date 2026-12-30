// 1. Data: one object per slide
let slides = [
  { title: "Spirited Away", info: "Movie · 2001", base: "#a8d8ff", accent: "#ffafcc" },
  { title: "Frieren", info: "Series · 2023", base: "#b8f2d8", accent: "#cdb4ff" },
  { title: "Demon Slayer", info: "Series · 2019", base: "#bde0fe", accent: "#ffc8a2" }
];

// 2. Find the elements we will change
const hero = document.querySelector(".hero");
const title = document.querySelector("#title");
const info = document.querySelector("#info");

let current = 0;
let timer;

// 3. Put one slide on the screen
function showSlide(index) {
  // wraps around: after the last comes the first, and the reverse
  current = (index + slides.length) % slides.length;
  const slide = slides[current];

  document.querySelector("#hero-actions").hidden = !slide.anime;
  title.textContent = slide.title;
  info.textContent = slide.info;
  // Use the banner picture if we have one, otherwise the colour split
  hero.style.background = slide.banner
    ? `linear-gradient(to top, #fff0f8, transparent 55%), url("${slide.banner}") center / cover`
    : `linear-gradient(115deg, ${slide.base} 55%, ${slide.accent} 55%)`;
}

// 4. Move automatically every 5 seconds
function startTimer() {
  clearInterval(timer);
  timer = setInterval(() => showSlide(current + 1), 5000);
}

// 5. Arrow buttons
document.querySelector("#prev").addEventListener("click", () => {
  showSlide(current - 1);
  startTimer();
});
document.querySelector("#next").addEventListener("click", () => {
  showSlide(current + 1);
  startTimer();
});

showSlide(0);
startTimer();

// 6. Ask AniList for the trending anime
const query = `
  query {
    Page(perPage: 50) {
      media(type: ANIME, sort: TRENDING_DESC, isAdult: false) {
        id
        title { english romaji }
        description(asHtml: false)
        episodes
        format
        coverImage { large color }
        bannerImage
        averageScore
        seasonYear
        genres
      }
    }
  }`;

// 7. Make one poster card
function makeCard(anime) {
  const card = document.createElement("article");
  card.className = "poster";

  const img = document.createElement("img");
  img.src = anime.coverImage.large;
  img.alt = "";

  const name = document.createElement("h3");
  name.textContent = anime.title.english || anime.title.romaji;

  const score = document.createElement("p");
  score.textContent = anime.averageScore
    ? `★ ${(anime.averageScore / 10).toFixed(1)}`
    : "Not rated yet";

  card.append(img, name, score);
  card.tabIndex = 0;
  card.addEventListener("click", () => openDetails(anime));
  card.addEventListener("keydown", e => { if (e.key === "Enter") openDetails(anime); });
  return card;
}

// 8. Fetch the data and update the page
async function loadTrending() {
  const status = document.querySelector("#status");
  try {
    const response = await fetch("https://graphql.anilist.co", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query })
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const list = (await response.json()).data.Page.media;

    document.querySelector("#trending").append(...list.slice(0, 12).map(makeCard));
    setupBrowse(list);
    buildExtras(list);
    status.textContent = "";

    // the first five with a banner become the slides
    const withBanner = list.filter(a => a.bannerImage).slice(0, 5);
    if (withBanner.length) {
      slides = withBanner.map(a => ({
        title: a.title.english || a.title.romaji,
        info: a.seasonYear ? String(a.seasonYear) : "",
        banner: a.bannerImage,
        anime: a,
        accent: a.coverImage.color || "#ffafcc"
      }));
      showSlide(0);
    }
  } catch (error) {
    console.error(error);
    status.textContent = "Couldn’t load anime. Check your connection and refresh.";
  }
}

// 9. Browse: filter, sort and paginate the list in the browser
const PER_PAGE = 10;
let allAnime = [];
let page = 1;

const search = document.querySelector("#search");
const genre = document.querySelector("#genre");
const sort = document.querySelector("#sort");

function setupBrowse(list) {
  allAnime = list;
  const genres = [...new Set(list.flatMap(a => a.genres))].sort();
  genre.append(...genres.map(g => new Option(g, g)));
  showPage();
}

function showPage() {
  const text = search.value.toLowerCase();

  const matches = allAnime
    .filter(a => (a.title.english || a.title.romaji).toLowerCase().includes(text))
    .filter(a => !genre.value || a.genres.includes(genre.value))
    .sort((a, b) => sort.value === "high"
      ? (b.averageScore || 0) - (a.averageScore || 0)
      : (a.averageScore || 0) - (b.averageScore || 0));

  const totalPages = Math.max(1, Math.ceil(matches.length / PER_PAGE));
  const start = (page - 1) * PER_PAGE;
  const grid = document.querySelector("#grid");
  grid.replaceChildren(...matches.slice(start, start + PER_PAGE).map(makeCard));
  if (!matches.length) grid.textContent = "No anime match. Try another search.";

  // one button for each page
  const buttons = [];
  for (let i = 1; i <= totalPages; i++) {
    const button = document.createElement("button");
    button.textContent = i;
    if (i === page) button.className = "active";
    button.addEventListener("click", () => {
      page = i;
      showPage();
    });
    buttons.push(button);
  }
  document.querySelector("#pages").replaceChildren(...buttons);
}

// any change to a filter goes back to page 1
[search, genre, sort].forEach(control =>
  control.addEventListener("input", () => {
    page = 1;
    showPage();
  })
);

loadTrending();
