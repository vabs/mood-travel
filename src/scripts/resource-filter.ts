// Filters on /journey/[journey]/ and the Explore leaf: unlike route
// refinement, these hide non-matching resource rows outright — a person has
// already committed to this route, so narrowing the list is the point.
export function initResourceFilter(): void {
  const form = document.querySelector<HTMLFormElement>(".resource-filter-form");
  if (!form) return;

  const rows = [...document.querySelectorAll<HTMLElement>(".resource-row")];

  const empty = document.querySelector<HTMLElement>("[data-filter-empty]");

  function selected(name: string): string[] {
    return [...form!.querySelectorAll<HTMLInputElement>(`input[name="${name}"]:checked`)].map((i) => i.value);
  }

  function apply() {
    const types = selected("type");
    const tempos = selected("tempo");
    const availabilities = selected("availability");
    const excludedWarnings = selected("exclude_warning");

    for (const row of rows) {
      const type = row.dataset.type ?? "";
      const tempo = row.dataset.tempo ?? "";
      const availability = row.dataset.availability ?? "";
      const warnings = (row.dataset.warnings ?? "").split(" ").filter(Boolean);

      const matchesType = types.length === 0 || types.includes(type);
      const matchesTempo = tempos.length === 0 || tempos.includes(tempo);
      const matchesAvailability = availabilities.length === 0 || availabilities.includes(availability);
      const hasExcludedWarning = warnings.some((w) => excludedWarnings.includes(w));

      const hide = !matchesType || !matchesTempo || !matchesAvailability || hasExcludedWarning;
      row.hidden = hide;
      // On the Explore leaf each row sits in an <li> alongside its journey
      // context line — hiding only the row would strand that line.
      const item = row.closest("li");
      if (item) item.hidden = hide;
    }

    if (empty) empty.hidden = rows.some((row) => !row.hidden);

    for (const group of document.querySelectorAll<HTMLElement>(".type-group")) {
      const visibleRows = group.querySelectorAll(".resource-row:not([hidden])");
      group.hidden = visibleRows.length === 0;
    }
  }

  const params = new URLSearchParams(window.location.search);
  for (const input of form.querySelectorAll<HTMLInputElement>('input[name="type"], input[name="tempo"]')) {
    if (params.has(input.name)) input.checked = params.getAll(input.name).includes(input.value);
  }
  if (form.querySelector('input[name="type"]:checked, input[name="tempo"]:checked')) {
    const disclosure = form.closest("details");
    if (disclosure && (params.has("type") || params.has("tempo"))) disclosure.open = true;
  }

  form.addEventListener("change", apply);
  apply();
}
