// Busca en los releases del repositorio el instalador más reciente de cada sistema.
// Los nombres son los que crean los scripts de publicación de Katy Designer:
//   KatyDesigner_<versión>_x64_Setup.exe   KatyDesigner_<versión>_arm64.pkg

const REPOSITORY = "KingSlave/App-KatyDesigner";
const RELEASES_API = `https://api.github.com/repos/${REPOSITORY}/releases?per_page=100`;

// GitHub permite pocas consultas por hora sin credenciales y una escuela entera puede compartir la misma dirección.
const CACHE_KEY = "katy-releases";
const CACHE_TIME = 5 * 60 * 1000;

// La primera variante disponible es la principal; las demás quedan como enlace secundario.
const PLATFORMS = {
  windows: {
    name: "Windows",
    variants: [
      { label: "Windows de 64 bits", file: /^KatyDesigner_.+_x64_Setup\.exe$/i },
      { label: "Windows con ARM", file: /^KatyDesigner_.+_arm64_Setup\.exe$/i },
    ],
  },
  macos: {
    name: "Mac",
    variants: [
      { label: "Mac con Apple Silicon", file: /^KatyDesigner_.+_arm64\.pkg$/i },
      { label: "Mac con Intel", file: /^KatyDesigner_.+_x64\.pkg$/i },
    ],
  },
};

const versionOf = (release) => release.tag_name.replace(/^v/i, "");

function newerFirst(a, b) {
  return versionOf(b).localeCompare(versionOf(a), "en", { numeric: true });
}

/** Instaladores más recientes de un sistema. Una versión publicada solo en otro sistema no cuenta. */
function findInstallers(releases, platform) {
  const published = releases.filter((r) => !r.draft && !r.prerelease).sort(newerFirst);
  return PLATFORMS[platform].variants.flatMap(({ label, file }) => {
    for (const release of published) {
      const asset = release.assets.find((a) => a.state === "uploaded" && file.test(a.name));
      if (asset) {
        return [{ label, version: versionOf(release), date: release.published_at, size: asset.size, url: asset.browser_download_url }];
      }
    }
    return [];
  });
}

function readCache() {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY));
  } catch {
    return null;
  }
}

function writeCache(releases) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ time: Date.now(), releases }));
  } catch {
    // Sin almacenamiento, la próxima visita vuelve a consultar.
  }
}

/** Conserva solo lo que se usa, para no guardar toda la respuesta de GitHub. */
function trim(release) {
  const { tag_name, draft, prerelease, published_at, assets } = release;
  return {
    tag_name, draft, prerelease, published_at,
    assets: assets.map(({ name, state, size, browser_download_url }) => ({ name, state, size, browser_download_url })),
  };
}

async function loadReleases() {
  const cached = readCache();
  if (cached && Date.now() - cached.time < CACHE_TIME) return cached.releases;
  try {
    const response = await fetch(RELEASES_API, { headers: { Accept: "application/vnd.github+json" } });
    if (!response.ok) throw new Error(`GitHub respondió ${response.status}`);
    const releases = (await response.json()).map(trim);
    writeCache(releases);
    return releases;
  } catch (error) {
    if (cached) return cached.releases;
    throw error;
  }
}

function setButton(button, title, detail, href) {
  button.querySelector("span").textContent = title;
  button.querySelector("small").textContent = detail;
  if (href) {
    button.href = href;
    button.removeAttribute("role");
    button.removeAttribute("aria-disabled");
  }
}

const formatDate = (date) => new Intl.DateTimeFormat("es-MX", { dateStyle: "long" }).format(new Date(date));
const formatSize = (bytes) => `${new Intl.NumberFormat("es-MX", { maximumFractionDigits: 1 }).format(bytes / 1e6)} MB`;

function show(platform, installers) {
  const [main, ...others] = installers;
  if (!main) return; // La página ya dice «Próximamente».

  const { name } = PLATFORMS[platform];
  for (const button of document.querySelectorAll(`[data-download="${platform}"]`)) {
    setButton(button, `Descargar para ${name}`, `Versión ${main.version}`, main.url);
  }

  const card = document.querySelector(`[data-platform="${platform}"]`);
  const fill = (field, value) => {
    const cell = card.querySelector(`[data-field="${field}"]`);
    cell.textContent = value;
    cell.parentElement.hidden = false;
  };
  fill("version", main.version);
  fill("device", main.label);
  fill("date", formatDate(main.date));
  fill("size", formatSize(main.size));

  for (const other of others) {
    const link = document.createElement("a");
    link.className = "other";
    link.href = other.url;
    link.textContent = `Descargar para ${other.label} (${other.version})`;
    card.querySelector("footer").append(link);
  }
}

/** No poder consultar no es lo mismo que no tener releases, así que no se dice «Próximamente». */
function showUnknown() {
  for (const platform of Object.keys(PLATFORMS)) {
    for (const button of document.querySelectorAll(`[data-download="${platform}"]`)) {
      setButton(button, `Descargar para ${PLATFORMS[platform].name}`, "No disponible por ahora");
    }
    document.querySelector(`[data-platform="${platform}"] [data-field="version"]`).textContent = "Sin comprobar";
  }
  document.querySelector("#download-note").textContent =
    "No se pudo comprobar cuál es la última versión. Vuelve a cargar la página en unos minutos.";
}

/** Pone primero el sistema de quien visita la página. */
function orderByVisitor() {
  const system = navigator.userAgentData?.platform ?? navigator.platform ?? "";
  const isMac = /^mac/i.test(system) && navigator.maxTouchPoints < 2;
  for (const list of document.querySelectorAll("[data-downloads]")) {
    const mac = list.querySelector('[data-download="macos"], [data-platform="macos"]');
    if (isMac) list.prepend(mac);
  }
  const [, second] = document.querySelectorAll(".actions .button");
  second.classList.add("secondary");
}

orderByVisitor();
loadReleases()
  .then((releases) => {
    for (const platform of Object.keys(PLATFORMS)) show(platform, findInstallers(releases, platform));
  })
  .catch(showUnknown);
