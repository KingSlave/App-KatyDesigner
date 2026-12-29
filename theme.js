// Tema claro u oscuro. Sigue al sistema hasta que la persona elige el contrario con el interruptor.
// Se carga sin «defer» para aplicar el tema antes de dibujar la página.
//
// Todo lo que cambia con el tema (hoja oscura, imágenes, color de la barra del navegador) usa la condición
// «prefers-color-scheme» en su atributo «media». Para forzar un tema basta con sustituirla en esos atributos.
(() => {
  const THEME_KEY = "katy-theme";
  const THEMED = 'link[media*="prefers-color-scheme"], meta[media*="prefers-color-scheme"], source[media*="prefers-color-scheme"], [data-media]';
  const CONDITION = /\(prefers-color-scheme: (light|dark)\)/g;
  const ALWAYS = "(min-width: 0px)";
  const NEVER = "(max-width: 0px)";

  const system = matchMedia("(prefers-color-scheme: dark)");
  const systemTheme = () => (system.matches ? "dark" : "light");
  let chosen = readChoice();

  function readChoice() {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      return saved === "light" || saved === "dark" ? saved : null;
    } catch {
      return null;
    }
  }

  function saveChoice() {
    try {
      if (chosen) localStorage.setItem(THEME_KEY, chosen);
      else localStorage.removeItem(THEME_KEY);
    } catch {
      // Sin almacenamiento, la elección dura hasta cerrar la página.
    }
  }

  function apply() {
    for (const element of document.querySelectorAll(THEMED)) {
      element.dataset.media ??= element.media;
      const media = chosen
        ? element.dataset.media.replace(CONDITION, (_, theme) => (theme === chosen ? ALWAYS : NEVER))
        : element.dataset.media;
      if (element.media !== media) element.media = media;
    }
    document.querySelector("#theme")?.setAttribute("aria-checked", (chosen ?? systemTheme()) === "dark");
  }

  // Las imágenes se ajustan conforme llegan, para no mostrar primero las del otro tema.
  apply();
  const observer = new MutationObserver(apply);
  observer.observe(document.documentElement, { childList: true, subtree: true });

  document.addEventListener("DOMContentLoaded", () => {
    observer.disconnect();
    apply();
    document.querySelector("#theme").addEventListener("click", () => {
      const next = (chosen ?? systemTheme()) === "dark" ? "light" : "dark";
      // Volver al tema del sistema equivale a seguirlo de nuevo.
      chosen = next === systemTheme() ? null : next;
      saveChoice();
      apply();
    });
  });
  system.addEventListener("change", apply);
})();
