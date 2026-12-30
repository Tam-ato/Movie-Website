const charQuery = `
  query ($name: String) {
    Media(search: $name, type: ANIME, isAdult: false) {
      title { english romaji }
      coverImage { color }
      characters(sort: [ROLE, RELEVANCE], perPage: 10) {
        edges {
          role
          node {
            name { full native }
            image { large }
            description(asHtml: false)
            gender
            age
          }
        }
      }
    }
  }`;

// Make an element with a class and some text
function el(tag, className, text = "") {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

// Remove spoilers (~! !~) and formatting symbols from the text
function clean(text) {
  return (text || "No description yet.")
    .replace(/~![\s\S]*?!~/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/__|\*\*/g, "");
}

function showCharacter(edge, animeTitle) {
  const c = edge.node;
  const text = el("div", "char-text");
  text.append(
    el("h2", "", c.name.full),
    el("p", "native", c.name.native || ""),
    el("p", "tags", [animeTitle, edge.role, c.gender, c.age && `Age ${c.age.replace(/-$/, "")}`]
      .filter(Boolean).join(" | ")),
    el("p", "bio", clean(c.description))
  );

  const art = document.createElement("img");
  art.src = c.image.large;
  art.alt = c.name.full;

  const giant = el("span", "giant", c.name.full.split(" ")[0]);
  document.querySelector("#profile").replaceChildren(giant, text, art);
}

async function loadCharacters(name) {
  const status = document.querySelector("#char-status");
  status.textContent = "Loading…";
  try {
    const response = await fetch("https://graphql.anilist.co", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: charQuery, variables: { name } })
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const anime = (await response.json()).data.Media;
    const animeTitle = anime.title.english || anime.title.romaji;
    const edges = anime.characters.edges;

    document.querySelector("#characters").style
      .setProperty("--theme", anime.coverImage.color || "#cdb4ff");

    const thumbs = edges.map(edge => {
      const button = el("button", "thumb");
      const img = document.createElement("img");
      img.src = edge.node.image.large;
      img.alt = edge.node.name.full;
      button.append(img);
      button.addEventListener("click", () => showCharacter(edge, animeTitle));
      return button;
    });
    document.querySelector("#thumbs").replaceChildren(...thumbs);
    if (edges.length) showCharacter(edges[0], animeTitle);
    status.textContent = edges.length ? "" : "No characters listed.";
  } catch (error) {
    console.error(error);
    status.textContent = "Couldn’t find that anime. Check the name and try again.";
  }
}

document.querySelector("#anime-form").addEventListener("submit", event => {
  event.preventDefault();
  loadCharacters(document.querySelector("#anime-name").value.trim());
});

