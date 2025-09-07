// --- DOM Elements ---
const pokedexContainer = document.getElementById("pokedex-container");
const filterButtonsContainer = document.getElementById("filter-buttons");
const loader = document.getElementById("loader");
const modalOverlay = document.getElementById("pokemon-modal-overlay");
const modalContent = document.getElementById("pokemon-modal-content");

// --- State ---
let allPokemonData = [];
const pokemonCount = 151;

// --- Type Colors (now uses CSS classes) ---
const typeColors = {
  fire: "type-fire",
  grass: "type-grass",
  water: "type-water",
  bug: "type-bug",
  normal: "type-normal",
  poison: "type-poison",
  electric: "type-electric",
  ground: "type-ground",
  fairy: "type-fairy",
  fighting: "type-fighting",
  psychic: "type-psychic",
  rock: "type-rock",
  ghost: "type-ghost",
  ice: "type-ice",
  dragon: "type-dragon",
  steel: "type-steel",
  flying: "type-flying",
};
const pokemonTypes = Object.keys(typeColors);

// --- API Fetching ---
const getPokemon = async (idOrName) => {
  const maxRetries = 3;
  let delay = 1000;
  for (let i = 0; i < maxRetries; i++) {
    try {
      const response = await fetch(
        `https://pokeapi.co/api/v2/pokemon/${idOrName}`
      );
      if (!response.ok)
        throw new Error(`HTTP error! status: ${response.status}`);
      return await response.json();
    } catch (error) {
      console.error(
        `Attempt ${i + 1} failed for Pokémon ${idOrName}:`,
        error.message
      );
      if (i < maxRetries - 1) {
        await new Promise((res) => setTimeout(res, delay));
        delay *= 2;
      } else {
        console.error(`All retries failed for Pokémon ${idOrName}.`);
        return null;
      }
    }
  }
};

const fetchAllPokemon = async () => {
  loader.style.display = "block";
  pokedexContainer.innerHTML = "";
  const pokemonPromises = Array.from({ length: pokemonCount }, (_, i) =>
    getPokemon(i + 1)
  );
  const results = await Promise.all(pokemonPromises);
  allPokemonData = results.filter((p) => p !== null);
  loader.style.display = "none";
  displayPokemon(allPokemonData);
};

const fetchEvolutionChain = async (speciesUrl) => {
  try {
    const speciesResponse = await fetch(speciesUrl);
    const speciesData = await speciesResponse.json();
    const evolutionResponse = await fetch(speciesData.evolution_chain.url);
    const evolutionData = await evolutionResponse.json();

    const evolutionLine = [];
    let currentStage = evolutionData.chain;
    while (currentStage) {
      evolutionLine.push(currentStage.species.name);
      currentStage = currentStage.evolves_to[0];
    }

    return await Promise.all(
      evolutionLine.map(async (name) => {
        let pokemon =
          allPokemonData.find((p) => p.name === name) ||
          (await getPokemon(name));
        return { name: pokemon.name, sprite: pokemon.sprites.front_default };
      })
    );
  } catch (error) {
    console.error("Error fetching evolution chain:", error);
    return [];
  }
};

// --- UI Rendering ---
const displayPokemon = (pokemonList) => {
  pokedexContainer.innerHTML = pokemonList
    .map((pokemon) => {
      const pokemonType = pokemon.types[0].type.name;
      const colorClass = typeColors[pokemonType] || typeColors.normal;
      const imageUrl =
        pokemon.sprites.other["official-artwork"].front_default ||
        pokemon.sprites.front_default;
      const typesHTML = pokemon.types
        .map(
          (typeInfo) => `
            <span class="type-badge ${
              typeColors[typeInfo.type.name] || typeColors.normal
            }">
                ${typeInfo.type.name}
            </span>
        `
        )
        .join("");

      return `
            <div class="pokemon-card" data-id="${pokemon.id}">
                <div class="card-image-container ${colorClass}">
                    <img class="card-image" src="${imageUrl}" alt="${
        pokemon.name
      }">
                </div>
                <div class="card-content">
                    <p class="pokemon-id">#${pokemon.id
                      .toString()
                      .padStart(3, "0")}</p>
                    <h2 class="pokemon-name">${pokemon.name}</h2>
                    <div class="types-container">${typesHTML}</div>
                </div>
            </div>
        `;
    })
    .join("");
};

const createFilterButtons = () => {
  pokemonTypes.forEach((type) => {
    const button = document.createElement("button");
    button.textContent = type;
    button.dataset.type = type;
    button.className = `filter-btn ${typeColors[type] || typeColors.normal}`;
    filterButtonsContainer.appendChild(button);
  });
};

const showPokemonDetails = async (pokemon) => {
  const primaryType = pokemon.types[0].type.name;
  const colorClass = typeColors[primaryType] || typeColors.normal;
  const maxStat = 200;

  const formatStatName = (name) =>
    ({
      hp: "HP",
      attack: "Attack",
      defense: "Defense",
      "special-attack": "Sp. Atk",
      "special-defense": "Sp. Def",
      speed: "Speed",
    }[name] || name);

  const statsHTML = pokemon.stats
    .map(
      (statInfo) => `
        <div class="stat-row">
            <span class="stat-name">${formatStatName(statInfo.stat.name)}</span>
            <div class="stat-bar-container">
                <div class="stat-bar ${colorClass}" style="width: ${
        (statInfo.base_stat / maxStat) * 100
      }%">${statInfo.base_stat}</div>
            </div>
        </div>
    `
    )
    .join("");

  const movesHTML = pokemon.moves
    .slice(0, 4)
    .map(
      (moveInfo) => `
        <span class="move-badge">${moveInfo.move.name.replace("-", " ")}</span>
    `
    )
    .join("");

  const modalHTML = `
        <button id="close-modal-btn">&times;</button>
        <div class="modal-header ${colorClass}">
            <img src="${
              pokemon.sprites.other["official-artwork"].front_default ||
              pokemon.sprites.front_default
            }" alt="${pokemon.name}">
            <h2>${pokemon.name}</h2>
            <p>#${pokemon.id.toString().padStart(3, "0")}</p>
        </div>
        <div class="modal-body">
            <div class="modal-grid">
                <div><h3>Height</h3><p>${pokemon.height / 10} m</p></div>
                <div><h3>Weight</h3><p>${pokemon.weight / 10} kg</p></div>
            </div>
            <div class="stats-container"><h3 class="modal-section-title">Stats</h3>${statsHTML}</div>
            <div class="moves-container"><h3 class="modal-section-title">Moves</h3>${movesHTML}</div>
            <h3 class="modal-section-title">Evolutions</h3>
            <div id="evolution-container"><p>Loading evolutions...</p></div>
        </div>`;
  modalContent.innerHTML = modalHTML;
  modalOverlay.classList.remove("hidden");
  document
    .getElementById("close-modal-btn")
    .addEventListener("click", closeModal);

  const evolutions = await fetchEvolutionChain(pokemon.species.url);
  const evolutionContainer = document.getElementById("evolution-container");
  if (evolutions.length > 1) {
    evolutionContainer.innerHTML = evolutions
      .map(
        (evo, index) => `
            <div class="evolution-stage">
                <img src="${evo.sprite}" alt="${evo.name}"><p>${evo.name}</p>
            </div>
            ${
              index < evolutions.length - 1
                ? '<span class="evolution-arrow">&rarr;</span>'
                : ""
            }
        `
      )
      .join("");
  } else {
    evolutionContainer.innerHTML = "<p>This Pokémon does not evolve.</p>";
  }
};

const closeModal = () => modalOverlay.classList.add("hidden");

// --- Event Handling ---
filterButtonsContainer.addEventListener("click", (event) => {
  const clickedButton = event.target.closest(".filter-btn");
  if (!clickedButton) return;

  document
    .querySelectorAll(".filter-btn")
    .forEach((btn) => btn.classList.remove("active"));
  clickedButton.classList.add("active");

  const type = clickedButton.dataset.type;
  const filteredPokemon =
    type === "all"
      ? allPokemonData
      : allPokemonData.filter((p) => p.types.some((t) => t.type.name === type));
  displayPokemon(filteredPokemon);
});

pokedexContainer.addEventListener("click", (event) => {
  const card = event.target.closest(".pokemon-card");
  if (card) {
    const selectedPokemon = allPokemonData.find((p) => p.id == card.dataset.id);
    if (selectedPokemon) showPokemonDetails(selectedPokemon);
  }
});

modalOverlay.addEventListener("click", (event) => {
  if (event.target === modalOverlay) closeModal();
});


createFilterButtons();
fetchAllPokemon();
