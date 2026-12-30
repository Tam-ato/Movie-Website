// ===== Intro screen (shown once per browser tab) =====
const intro = document.querySelector("#intro");
intro.hidden = sessionStorage.getItem("introSeen") === "yes";
document.querySelector("#enter").addEventListener("click", () => {
  sessionStorage.setItem("introSeen", "yes");
  intro.hidden = true;
});

// ===== Mood picker: each mood is matched to a genre =====
const moods = {
  "😂 Laugh": "Comedy",
  "⚔️ Action": "Action",
  "🥹 Cry": "Drama",
  "💗 Romance": "Romance",
  "✨ Escape": "Fantasy"
};

// Called by script.js once the anime have arrived
function buildExtras(list) {
  // posters behind the intro card
  document.querySelector("#collage").replaceChildren(...list.slice(0, 24).map(a => {
    const img = document.createElement("img");
    img.src = a.coverImage.large;
    img.alt = "";
    return img;
  }));

  // top 10, numbered
  const top = [...list].sort((a, b) => (b.averageScore || 0) - (a.averageScore || 0)).slice(0, 10);
  document.querySelector("#top").replaceChildren(...top.map((anime, i) => {
    const card = makeCard(anime);
    card.append(el("b", "rank", i + 1));
    return card;
  }));

  const showMood = genreName => {
    const matches = list.filter(a => a.genres.includes(genreName)).slice(0, 8);
    document.querySelector("#mood-results").replaceChildren(...matches.map(makeCard));
  };

  const buttons = Object.entries(moods).map(([label, genreName]) =>
    button(label, () => showMood(genreName)));

  // pick any anime at random
  buttons.push(button("🎲 Surprise me", () =>
    openDetails(list[Math.floor(Math.random() * list.length)])));

  document.querySelector("#moods").replaceChildren(...buttons);
  showMood("Comedy");
}
