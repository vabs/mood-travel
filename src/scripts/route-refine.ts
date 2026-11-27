interface RecommendationOption {
  type: string;
  tempo: string;
}

export function initRouteRefine(): void {
  const form = document.querySelector<HTMLFormElement>(".refine-form");
  const list = document.querySelector<HTMLUListElement>(".route-cards");
  const panel = form?.closest("details");
  const status = form?.querySelector<HTMLElement>("[data-refine-status]");
  const reset = form?.querySelector<HTMLButtonElement>('button[type="reset"]');
  const selection = panel?.querySelector<HTMLElement>("[data-refine-selection]");
  if (!form || !list || !panel || !status || !reset || !selection) return;

  const routes = [...list.querySelectorAll<HTMLLIElement>(".route-card")].map((card) => {
    const link = card.querySelector<HTMLAnchorElement>("[data-journey-action]");
    return {
      card,
      link,
      href: link?.href,
      directions: (card.dataset.manageableFeelings ?? "").split(" "),
      options: JSON.parse(card.dataset.options ?? "[]") as RecommendationOption[],
      feedback: card.querySelector<HTMLElement>("[data-route-match]"),
    };
  });

  function apply() {
    const data = new FormData(form!);
    const formats = data.getAll("type");
    const tempos = data.getAll("tempo");
    const directions = data.getAll("direction");
    const selected = formats.length + tempos.length + directions.length;
    const scores = routes.map((route) => {
      const directionMatches = directions.length === 0 || directions.some((direction) => route.directions.includes(String(direction)));
      const count = directionMatches ? route.options.filter(({ type, tempo }) =>
        (formats.length === 0 || formats.includes(type)) &&
        (tempos.length === 0 || tempos.includes(tempo)),
      ).length : 0;

      if (route.feedback) {
        route.feedback.hidden = selected === 0;
        route.feedback.textContent = count ? `${count} matching ${count === 1 ? "recommendation" : "recommendations"}` : "No exact matches in this journey";
      }

      if (route.link && route.href) {
        const url = new URL(route.href);
        if (count > 0) {
          for (const type of formats) url.searchParams.append("type", String(type));
          for (const tempo of tempos) url.searchParams.append("tempo", String(tempo));
        }
        route.link.href = url.href;
      }
      return { card: route.card, count };
    });

    scores.sort((a, b) => Number(b.count > 0) - Number(a.count > 0));
    list!.append(...scores.map(({ card }) => card));
    const count = scores.reduce((total, route) => total + route.count, 0);
    const label = count === 1 ? "recommendation" : "recommendations";
    status!.textContent = selected === 0 ? `${count} ${label} to explore`
      : count > 0 ? `${count} matching ${label}`
      : "No exact matches. Clear a filter to see more options.";
    reset!.hidden = selected === 0;
    selection!.hidden = selected === 0;
    selection!.textContent = `${selected} selected`;
  }

  form.addEventListener("change", apply);
  form.addEventListener("reset", () => {
    // Reset's default action clears the controls after the event dispatch.
    requestAnimationFrame(() => {
      apply();
      form.querySelector<HTMLInputElement>('input[type="checkbox"]')?.focus();
    });
  });
  apply();
  panel.hidden = false;
}
