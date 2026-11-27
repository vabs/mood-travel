import { resolveSearch, type SearchableMood, type SearchableSynonym } from "../lib/resolveSearch";
import { withBase } from "../lib/site";

interface SearchIndex {
  moods: SearchableMood[];
  synonyms: SearchableSynonym[];
}

export function initLiveSearch(): void {
  const input = document.querySelector<HTMLInputElement>("#feeling-search");
  const form = input?.form;
  const results = document.getElementById("live-results");
  if (!form || !input || !results) return;

  const browseFormats = form.hasAttribute("data-browse-formats");
  const prefix = browseFormats ? "/explore/" : "/feeling/";
  let index: SearchIndex | undefined;
  let debounce: ReturnType<typeof setTimeout>;

  function link(path: string, text: string): HTMLAnchorElement {
    const anchor = document.createElement("a");
    anchor.href = withBase(path);
    anchor.textContent = text;
    return anchor;
  }

  function update(submit = false): boolean {
    if (!index) return false;
    const result = resolveSearch(input!.value, index.moods, index.synonyms);
    results!.replaceChildren();
    if (result.state === "empty") return false;

    const panel = document.createElement("div");
    panel.className = "live-result";
    const knownTerm = !browseFormats && index.synonyms.some(({ term }) => term === result.query);
    if (result.state === "exact") {
      const term = knownTerm ? result.query.replace(/\s+/g, "-") : result.moodId;
      const mood = index.moods.find(({ id }) => id === result.moodId);
      const match = link(`${prefix}${term}/`, `See ${browseFormats ? "formats" : "routes"} for ${knownTerm ? result.query : mood?.label ?? term}`);
      if (submit) {
        window.location.assign(match.href);
        return true;
      }
      panel.append(match);
    } else if (result.state === "candidates") {
      const caption = document.createElement("p");
      caption.textContent = `Which feeling is closest to “${result.query}”?`;
      const choices = document.createElement("ul");
      for (const { moodId } of result.candidates) {
        const mood = index.moods.find(({ id }) => id === moodId);
        const item = document.createElement("li");
        item.append(link(`${prefix}${moodId}/`, mood?.label ?? moodId));
        choices.append(item);
      }
      panel.append(caption, choices);
    } else {
      panel.append(`No routes match “${result.query}”. `);
      panel.append(link(browseFormats ? "/explore/" : "/feelings/", "Browse all feelings"));
    }
    results!.append(panel);
    if (submit) panel.querySelector("a")?.focus();
    return true;
  }

  fetch(withBase("/search-index.json"))
    .then((response) => response.json())
    .then((data: SearchIndex) => {
      index = data;
      if (!input.value) input.value = new URLSearchParams(window.location.search).get("q") ?? "";
      update();
    })
    .catch(() => {
      // The static feelings directory is the form's native destination.
    });

  input.addEventListener("input", () => {
    clearTimeout(debounce);
    debounce = setTimeout(() => update(), 150);
  });
  form.addEventListener("submit", (event) => {
    clearTimeout(debounce);
    if (update(true)) event.preventDefault();
  });
}
