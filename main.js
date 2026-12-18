// Crear el mapa
const map = L.map('map').setView([43.5, -6.5], 5);

// Crear panes
map.createPane('paneLineas');
map.getPane('paneLineas').style.zIndex = 400;

map.createPane('paneNodos');
map.getPane('paneNodos').style.zIndex = 500;

// Añadir mapa base
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);

// Cargar macroregión atlántica y detectar región rota
fetch('data/regiones_nuts2.geojson')
  .then(response => response.json())
  .then(geojson => {
    geojson.features.forEach(feature => {
      try {
        L.geoJSON(feature, {
          style: {
            color: "#60a5fa",
            weight: 1.5,
            fillColor: "#93c5fd",
            fillOpacity: 0.35
          }
        }).addTo(map);

        console.log("OK:", feature.properties.NUTS_ID, feature.properties.NUTS_NAME);
      } catch (error) {
        console.error("REGIÓN CON ERROR:", feature.properties.NUTS_ID, feature.properties.NUTS_NAME, error);
      }
    });
  })
  .catch(error => {
    console.error('Error al cargar la macroregión:', error);
  });

// References to dropdowns
const alianzaSelect = document.getElementById('alianzaSelect');
const programaSelect = document.getElementById('programaSelect');
const erasmusMundusSelect = document.getElementById('erasmusMundusSelect');
const regionSelect = document.getElementById('regionSelect');
const paisSelect = document.getElementById('paisSelect');
const coveSectorSelect = document.getElementById('coveSectorSelect');
const coveRegionSelect = document.getElementById('coveRegionSelect');
const coveCountrySelect = document.getElementById('coveCountrySelect');

// Reset filters buttons
const resetUniversityFilters =
  document.getElementById('resetUniversityFilters');

const resetCoveFilters =
  document.getElementById('resetCoveFilters');

resetUniversityFilters.addEventListener('click', function () {

  alianzaSelect.value = "todas";
  programaSelect.value = "todos";
  erasmusMundusSelect.value = "todos";
  regionSelect.value = "todas";
  paisSelect.value = "todos";

  closeSidePanel();
  aplicarFiltro();

});

resetCoveFilters.addEventListener('click', function () {

  coveSectorSelect.value = "todos";
  coveRegionSelect.value = "todas";
  coveCountrySelect.value = "todos";

  closeSidePanel();
  aplicarFiltroCoves();

});

// About this map modal

const aboutMapButton =
  document.getElementById('aboutMapButton');

const aboutMapModal =
  document.getElementById('aboutMapModal');

const closeAboutMap =
  document.getElementById('closeAboutMap');

aboutMapButton.addEventListener('click', function () {
  aboutMapModal.showModal();
});

closeAboutMap.addEventListener('click', function () {
  aboutMapModal.close();
});

// Close modal when clicking outside

aboutMapModal.addEventListener('click', function (event) {

  const rect = aboutMapModal.getBoundingClientRect();

  const clickedOutside =
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom;

  if (clickedOutside) {
    aboutMapModal.close();
  }

});

// Open and close filters panel

const filtersPanel = document.getElementById('filters-panel');
const openFiltersButton = document.getElementById('openFilters');
const closeFiltersButton = document.getElementById('closeFilters');

closeFiltersButton.addEventListener('click', function () {

  filtersPanel.classList.add('hidden');
  openFiltersButton.classList.remove('hidden');

  requestAnimationFrame(() => {
    map.invalidateSize({ pan: false });
  });

});

openFiltersButton.addEventListener('click', function () {

  filtersPanel.classList.remove('hidden');
  openFiltersButton.classList.add('hidden');

  requestAnimationFrame(() => {
    map.invalidateSize({ pan: false });
  });

});

// References to mode selector
const universitiesMode = document.getElementById('universitiesMode');
const covesMode = document.getElementById('covesMode');

const closePanelButton = document.getElementById('close-panel');
const sidePanel = document.getElementById('side-panel');

universitiesMode.addEventListener('click', function () {
  universitiesMode.classList.add('active');
  covesMode.classList.remove('active');

  document.getElementById('controls').classList.remove('hidden');
  document.getElementById('cove-controls').classList.add('hidden');

  // Ocultar CoVEs
  marcadoresCoves.forEach(item => {
    map.removeLayer(item.marker);
  });

  // Restaurar universidades y líneas según los filtros actuales
  aplicarFiltro();
  closeSidePanel();
  map.invalidateSize();
});

covesMode.addEventListener('click', function () {
  covesMode.classList.add('active');
  universitiesMode.classList.remove('active');

  document.getElementById('controls').classList.add('hidden');
  document.getElementById('cove-controls').classList.remove('hidden');

  // Ocultar universidades
  marcadoresUniversidades.forEach(item => {
    map.removeLayer(item.marker);
  });

  // Ocultar líneas de programas EDL y Erasmus Mundus
  [...lineasProgramas, ...lineasErasmusMundus].forEach(item => {
    map.removeLayer(item.visible);
    map.removeLayer(item.hover);
  });

  // Mostrar CoVEs
  aplicarFiltroCoves();
  closeSidePanel();
  map.invalidateSize();
});

function closeSidePanel() {
  if (sidePanel) {
    sidePanel.classList.add("hidden");
  }
}

if (closePanelButton) {
  closePanelButton.addEventListener('click', closeSidePanel);
}

// TU PALETA DE COLORES
const paletaColores = [
  "#b80000",
  "#ff1414",
  "#ffa8a8",
  "#cc1a91",
  "#ff45d7",
  "#fc96e2",
  "#9b02af",
  "#de54f0",
  "#b679f0",
  "#bd1dfc",
  "#7e00af",
  "#e49fff",
  "#9488ff",
  "#5b49ff",
  "#0509cc",
  "#81c6ff",
  "#00a2ff",
  "#0084d1",
  "#25b9d3",
  "#19e9f0",
  "#009b6c",
  "#0c5a43",
  "#5adaba",
  "#35fc60",
  "#02ad27",
  "#8ecf74",
  "#88eb08",
  "#668f30",
  "#ebe704",
  "#dfab00",
  "#c98b3a",
  "#927d44",
  "#ffd04d",
  "#ffb349",
  "#ff9c40",
  "#ff8800",
];

// Colores asignados a cada alianza
const coloresPorAlianza = {};
const coloresPorPrograma = {};

// Lista de marcadores para poder filtrarlos
let marcadoresUniversidades = [];
let universidadesPorNombre = {};
let lineasProgramas = [];
let marcadoresCoves = [];

// Erasmus Mundus
let programasErasmusMundus = [];
let erasmusPorUniversidad = {};
let lineasErasmusMundus = [];

function openSidePanel(data) {
  const panel = document.getElementById("side-panel");
  const content = document.getElementById("panel-content");

  if (!panel || !content) {
    console.error("Side panel not found in HTML");
    return;
  }

  panel.classList.remove("hidden");

    // Panel lateral de CoVEs

  if (data.type === "cove") {

    const sectorColor = getCoveSectorColor(data.sector);

    content.innerHTML = `

      <h2 id="covePanelName"></h2>

      <p class="panel-subtitle"
         id="covePanelRegion"></p>

      <p class="panel-subtitle"
         id="covePanelCountry"></p>

           <div style="
        background: ${sectorColor}1A;
        border-left: 4px solid ${sectorColor};
        border-radius: 6px;
        padding: 12px;
        margin-top: 15px;
        margin-bottom: 15px;
      ">

        <h4 style="
          color: ${sectorColor};
          margin: 0 0 8px;
        ">
          Sector
        </h4>

        <p id="covePanelSector"
           style="font-weight: 600;">
        </p>

        <hr style="
          border: none;
          border-top: 1px solid ${sectorColor}40;
          margin: 12px 0;
        ">

        <h4 style="
          color: ${sectorColor};
          margin: 0 0 8px;
        ">
          Website
        </h4>

        <p id="covePanelWebsite"></p>

      </div>

    `;

    document.getElementById("covePanelName").textContent =
      data.name || "Centre of Vocational Excellence";

    document.getElementById("covePanelRegion").textContent =
      data.region || "-";

    document.getElementById("covePanelCountry").textContent =
      data.country || "-";

    document.getElementById("covePanelSector").textContent =
      data.sector || "Not specified";

    const websiteContainer =
      document.getElementById("covePanelWebsite");

    websiteContainer.textContent = "Not available";

    if (data.website) {

      try {

        const websiteURL = new URL(data.website);

        if (
          websiteURL.protocol === "https:" ||
          websiteURL.protocol === "http:"
        ) {

          const link = document.createElement("a");

          link.href = websiteURL.href;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.textContent = "Project website";
          link.style.color = sectorColor;
          link.style.fontStyle = "italic";

          websiteContainer.textContent = "";
          websiteContainer.appendChild(link);

        }

      } catch (error) {
        console.warn("Invalid CoVE website:", data.website);
      }

    }

    return;
  }

  if (data.type === "university") {
    const allianceCircle = data.allianceColor
        ? `<span style="color:${data.allianceColor}; font-size: 24px; line-height: 1; vertical-align: middle; margin-right: 6px;">●</span>`
        : "";

    const allianceSection = data.allianceName
      ? `
        <div class="panel-section">
          <h4>European Universities alliance</h4>
          <p>
            ${allianceCircle}
            <strong>${data.allianceName}</strong>
          </p>
          ${
            data.allianceUrl
              ? `<p><a class="alliance-link" style="color:${data.allianceColor || '#475569'};" href="${data.allianceUrl}" target="_blank" rel="noopener noreferrer">${data.allianceName} website</a></p>`
              : ""
          }
        </div>
      `
      : `
        <div class="panel-section">
          <h4>European Universities alliance</h4>
          <p>No European Universities alliance identified</p>
        </div>
      `;

    const programmesSection =
      data.programmes && data.programmes.length > 0
        ? `
          <div class="panel-section">
            <h4>EDL Masters & Postgraduates</h4>
            ${data.programmes
              .map(programme => {
                const universitiesList =
                    programme.atlanticPartners && programme.atlanticPartners.length > 0
                    ? `
                      <ul style="margin: 6px 0 0 18px; padding: 0; font-size: 13px; line-height: 1.5;">
                        ${programme.atlanticPartners
                          .map(uni => {
                            const extra = uni.atlantic === false ? ", non-Atlantic" : "";
                            const line = `${uni.name}${uni.role ? ` (${uni.role}${extra})` : ""}`;
                            return (uni.role === "Coordinator" || uni.role === "Co-coordinator")
                              ? `<li><strong>${line}</strong></li>`
                              : `<li>${line}</li>`;
                          })
                          .join("")}
                      </ul>
                    `
                    : `<p style="margin: 6px 0 0 0; font-size: 13px; line-height: 1.5;">No Atlantic partner universities listed</p>`;

                const ownRole =
                  programme.role === "Coordinator" || programme.role === "Co-coordinator"
                    ? `<strong>${programme.role}</strong>`
                    : `${programme.role || "-"}`;

                const programmeLink = programme.url
                  ? `<p style="margin: 10px 0 0 0; font-size: 13px; font-style: italic;">
                      <a href="${programme.url}" target="_blank" rel="noopener noreferrer" style="color:${data.allianceColor || '#475569'};">
                        Programme link
                      </a>
                    </p>`
                  : "";

                return `
                  <div style="
                    margin: 12px 0 14px 0;
                    padding: 12px 14px;
                    background: ${data.allianceColor ? `${data.allianceColor}1A` : '#f3f4f6'};
                    border-radius: 10px;
                  ">
                    <p style="margin: 0 0 10px 0; font-weight: 700;"> ${programme.name}</p>

                    <p style="margin: 0 0 8px 0; font-size: 13px; line-height: 1.4;">
                      <strong>Role:</strong> ${ownRole}
                    </p>

                    <p style="margin: 0; font-weight: 700;">Atlantic universities involved:</p>
                    ${universitiesList}

                    ${programmeLink}
                  </div>
                `;
              })
              .join("")}
          </div>
        `
        : `
          <div class="panel-section">
            <h4>EDL Masters & Postgraduates</h4>
            <p>No joint programmes with Atlantic partners identified</p>
          </div>
        `;

    const erasmusMundusSection =
      data.erasmusMundus && data.erasmusMundus.length > 0
        ? `
          <div class="panel-section">
            <h4>Erasmus Mundus Masters</h4>

            ${data.erasmusMundus.map(programme => {

              const coordinators = programme.universities
                .filter(uni => uni.role === "Coordinator");

              const atlanticPartners = programme.universities
                .filter(uni =>
                  uni.atlantic === true &&
                  uni.role !== "Coordinator"
                );

              const internationalPartners = programme.universities
                .filter(uni =>
                  uni.atlantic === false &&
                  uni.role !== "Coordinator"
                );

              const countries = [...new Set(
                programme.universities.map(uni => uni.country)
              )].sort();

              const universityList = universities =>
                universities.length > 0
                  ? `<ul style="font-size: 13px; line-height: 1.5;">
                      ${universities.map(uni =>
                        `<li>${uni.name} (${uni.country})</li>`
                      ).join("")}
                    </ul>`
                  : `<p style="font-size: 13px;">None</p>`;

              return `
                <div style="
                  margin: 12px 0 14px 0;
                  padding: 12px 14px;
                  background: ${programme.color}1A;
                  border-left: 4px solid ${programme.color};
                  border-radius: 10px;
                ">

                  <p style="margin: 0 0 6px 0; font-weight: 700;">
                    ${programme.acronym}
                  </p>

                  <p style="margin: 0 0 12px 0; font-size: 14px;">
                    ${programme.programName}
                  </p>

                  <p style="font-size: 13px;">
                    <strong>Role:</strong> ${programme.role}
                  </p>

                  <p style="font-size: 13px;">
                    <strong>Coordinating institution:</strong>
                  </p>
                  ${universityList(coordinators)}

                  <p style="font-size: 13px;">
                    <strong>Atlantic partners:</strong>
                  </p>
                  ${universityList(atlanticPartners)}

                  <p style="font-size: 13px;">
                    <strong>Other international partners:</strong>
                  </p>
                  ${universityList(internationalPartners)}

                  <p style="font-size: 13px;">
                    <strong>Participating countries:</strong>
                    ${countries.join(", ")}
                  </p>

                  ${programme.url
                    ? `<p style="margin: 10px 0 0 0; font-size: 13px; font-style: italic;">
                        <a href="${programme.url}"
                           target="_blank"
                           rel="noopener noreferrer"
                           style="color: ${programme.color};">
                          Programme website
                        </a>
                      </p>`
                    : ""
                  }

                </div>
              `;

            }).join("")}

          </div>
        `
        : `
          <div class="panel-section">
            <h4>Erasmus Mundus Masters</h4>
            <p>No Erasmus Mundus programmes identified</p>
          </div>
        `;

    content.innerHTML = `
      <h2>${data.name || "No name"}</h2>
      <p class="panel-subtitle">${data.region || "-"}</p>
      <p class="panel-subtitle">${data.country || "-"}</p>

      ${allianceSection}
      ${programmesSection}
      ${erasmusMundusSection}
    `;

    return;
  }

    // Panel lateral de programas Erasmus Mundus
  if (data.type === "erasmusMundus") {

    const coordinators = data.universities.filter(uni =>
      uni.role === "Coordinator"
    );

    const atlanticPartners = data.universities.filter(uni =>
      uni.atlantic === true &&
      uni.role !== "Coordinator"
    );

    const internationalPartners = data.universities.filter(uni =>
      uni.atlantic === false &&
      uni.role !== "Coordinator"
    );

    const countries = [...new Set(
      data.universities.map(uni => uni.country)
    )].sort();

    const universityList = universities =>
      universities.length > 0
        ? `<ul style="font-size: 13px; line-height: 1.5;">
            ${universities.map(uni =>
              `<li>${uni.name} (${uni.country})</li>`
            ).join("")}
          </ul>`
        : `<p style="font-size: 13px;">None</p>`;

    content.innerHTML = `

      <h2 style="color: ${data.color || '#475569'};">
        ${data.acronym || ""}
      </h2>

      <p style="font-size: 16px; font-weight: 600;">
        ${data.programName}
      </p>

      <p class="panel-subtitle">
        Erasmus Mundus Joint Master
      </p>

      <div class="panel-section">
        <h4>Coordinating institution</h4>
        ${universityList(coordinators)}
      </div>

      <div class="panel-section">
        <h4>Atlantic partners</h4>
        ${universityList(atlanticPartners)}
      </div>

      <div class="panel-section">
        <h4>Other international partners</h4>
        ${universityList(internationalPartners)}
      </div>

      <div class="panel-section">
        <h4>Participating countries</h4>
        <p style="font-size: 13px; line-height: 1.5;">
          ${countries.join(", ")}
        </p>
      </div>

      ${data.url
        ? `<div class="panel-section">
            <a href="${data.url}"
               target="_blank"
               rel="noopener noreferrer"
               style="color: ${data.color || '#475569'}; font-style: italic;">
              Programme website
            </a>
          </div>`
        : ""
      }

    `;

    return;
  }

  if (data.type === "programme") {
    console.log("PANEL coordinators:", data.coordinators);
    console.log("PANEL atlanticPartners:", data.atlanticPartners);
    console.log("PANEL status:", data.status);
    console.log("PANEL programmeType:", data.programmeType);
    console.log("PANEL url:", data.url);

    const subtitleParts = [];

    if (data.status) subtitleParts.push(data.status);
    if (data.programmeType) subtitleParts.push(data.programmeType);

    const subtitleHtml = subtitleParts.length > 0
      ? `<p class="panel-subtitle">${subtitleParts.join(" · ")}</p>`
      : "";

    const coordinatorsHtml =
      data.coordinators && data.coordinators.length > 0
        ? `<ul>
            ${data.coordinators
              .map(uni => {
                const line = `${uni.name}${uni.role ? ` (${uni.role})` : ""}`;
                return (uni.role === "Coordinator" || uni.role === "Co-coordinator")
                  ? `<li><strong>${line}</strong></li>`
                  : `<li>${line}</li>`;
              })
              .join("")}
          </ul>`
        : `<p>No coordinator identified</p>`;

    const partnersHtml =
      data.atlanticPartners && data.atlanticPartners.length > 0
        ? `<ul>
            ${data.atlanticPartners
              .map(uni => {
                const line = `${uni.name}${uni.role ? ` (${uni.role})` : ""}`;
                return (uni.role === "Coordinator" || uni.role === "Co-coordinator")
                  ? `<li><strong>${line}</strong></li>`
                  : `<li>${line}</li>`;
              })
              .join("")}
          </ul>`
        : `<p>No Atlantic partners identified</p>`;

    const linkHtml = data.url
      ? `<p><a class="alliance-link" style="color:${data.color || '#475569'};" href="${data.url}" target="_blank" rel="noopener noreferrer">Programme website</a></p>`
      : "";

    content.innerHTML = `
      <h2>${data.name || "No name"}</h2>
      ${subtitleHtml}

      <div class="panel-section">
        <h4>Coordinating institution</h4>
        ${coordinatorsHtml}
      </div>

      <div class="panel-section">
        <h4>Atlantic partners</h4>
        ${partnersHtml}
      </div>

      <div class="panel-section">
        ${linkHtml}
      </div>
    `;

    return;
  }

  content.innerHTML = `
    <h3>${data.name || "No name"}</h3>
    <p>Type: ${data.type || "-"}</p>
  `;
}

// Función para obtener color
function obtenerColorAlianza(nombreAlianza) {
  if (
    !nombreAlianza ||
    nombreAlianza.trim() === "" ||
    nombreAlianza === "Without European Alliance"
  ) {
    return "#9ca3af"; // gris
  }

  if (!coloresPorAlianza[nombreAlianza]) {
    const index = Object.keys(coloresPorAlianza).length;
    const color = paletaColores[index % paletaColores.length];
    coloresPorAlianza[nombreAlianza] = color;
  }

  return coloresPorAlianza[nombreAlianza];
}

// Function to apply filters
function aplicarFiltro() {
  const alianzaSeleccionada = alianzaSelect.value;
  const programaSeleccionado = programaSelect.value;
  const erasmusSeleccionado = erasmusMundusSelect.value;
  const regionSeleccionada = regionSelect.value;
  const paisSeleccionado = paisSelect.value;

  const universidadesVisibles = new Set();

  marcadoresUniversidades.forEach(item => {
    const coincideAlianza =
      alianzaSeleccionada === "todas" ||
      (
        alianzaSeleccionada === "all-alliances" &&
        item.alianza !== "Without European Alliance"
      ) ||
      item.alianza === alianzaSeleccionada;

    const coincidePais =
      paisSeleccionado === "todos" ||
      item.pais === paisSeleccionado;

    const coincideRegion =
      regionSeleccionada === "todas" ||
      item.region === regionSeleccionada;

    const coincidePrograma =
      programaSeleccionado === "todos" ||
      (
        programaSeleccionado === "all-edl" &&
        item.programmes.length > 0
      ) ||
      item.programmes.some(p => p.name === programaSeleccionado);

    const coincideErasmusMundus =
      erasmusSeleccionado === "todos" ||
      (
        erasmusSeleccionado === "all-erasmus" &&
        item.erasmusMundus.length > 0
      ) ||
      item.erasmusMundus.some(p => p.acronym === erasmusSeleccionado);

    const mostrar =
      coincideAlianza &&
      coincidePais &&
      coincideRegion &&
      coincidePrograma &&
      coincideErasmusMundus;

   if (mostrar) {
        item.marker.addTo(map);
        item.marker.bringToFront();
        universidadesVisibles.add(item.name);
        } else {
        map.removeLayer(item.marker);
    }
  });

  lineasProgramas.forEach(item => {
    const coincideProgramaLinea =
      programaSeleccionado === "todos" ||
      programaSeleccionado === "all-edl" ||
      item.programmeName === programaSeleccionado;

    console.log("Selected programme:", programaSeleccionado);
    console.log("Line programme:", item.programmeName);

    const ocultarLineasSinAlianza = alianzaSeleccionada === "Without European Alliance";

    const mostrarLinea =
      erasmusSeleccionado === "todos" &&
      !ocultarLineasSinAlianza &&
      (universidadesVisibles.has(item.universityA) ||
      universidadesVisibles.has(item.universityB)) &&
      coincideProgramaLinea;

    if (mostrarLinea) {
      item.visible.addTo(map);
      item.hover.addTo(map);
    } else {
      map.removeLayer(item.visible);
      map.removeLayer(item.hover);
    }
  });

  // Filtrar conexiones Erasmus Mundus
  lineasErasmusMundus.forEach(item => {

    const coincideErasmus =
      erasmusSeleccionado === "todos" ||
      erasmusSeleccionado === "all-erasmus" ||
      item.acronym === erasmusSeleccionado;

    const coincideEDL =
      programaSeleccionado === "todos" ||
      (
        programaSeleccionado === "all-edl" &&
        marcadoresUniversidades.some(uni =>
          uni.programmes.some(p => p.name === item.programmeName)
        )
      ) ||
      item.programmeName === programaSeleccionado;

    const mostrarLineaErasmus =
      coincideErasmus &&
      coincideEDL &&
      universidadesVisibles.has(item.universityA) &&
      universidadesVisibles.has(item.universityB);

    if (mostrarLineaErasmus) {
      item.visible.addTo(map);
      item.hover.addTo(map);
    } else {
      map.removeLayer(item.visible);
      map.removeLayer(item.hover);
    }
  });
}

function aplicarFiltroCoves() {
  const paisSeleccionado = coveCountrySelect.value;
  const regionSeleccionada = coveRegionSelect.value;
  const sectorSeleccionado = coveSectorSelect.value;

  marcadoresCoves.forEach(item => {

    const coincidePais =
      paisSeleccionado === "todos" ||
      item.country === paisSeleccionado;

    const coincideRegion =
      regionSeleccionada === "todas" ||
      item.region === regionSeleccionada;

    const coincideSector =
      sectorSeleccionado === "todos" ||
      item.sector === sectorSeleccionado;

    const mostrar =
      coincidePais &&
      coincideRegion &&
      coincideSector;

    if (mostrar) {
      item.marker.addTo(map);
    } else {
      map.removeLayer(item.marker);
    }

  });
}

// Generar curvas para conexiones superpuestas
function generarCurva(coordsA, coordsB, desplazamiento) {

  const puntos = [];
  const segmentos = 40;

  const latA = coordsA.lat;
  const lngA = coordsA.lng;
  const latB = coordsB.lat;
  const lngB = coordsB.lng;

  const diferenciaLat = latB - latA;
  const diferenciaLng = lngB - lngA;

  for (let i = 0; i <= segmentos; i++) {

    const t = i / segmentos;
    const curva = Math.sin(Math.PI * t) * desplazamiento;

    const lat =
      latA + diferenciaLat * t +
      diferenciaLng * curva;

    const lng =
      lngA + diferenciaLng * t -
      diferenciaLat * curva;

    puntos.push([lat, lng]);
  }

  return puntos;
}

// Separar conexiones entre las mismas universidades
function separarLineasSuperpuestas() {

  const conexiones = new Map();

  [...lineasProgramas, ...lineasErasmusMundus].forEach(item => {

    const clave = [
      item.universityA,
      item.universityB
    ].sort().join("|||");

    if (!conexiones.has(clave)) {
      conexiones.set(clave, []);
    }

    conexiones.get(clave).push(item);
  });

  conexiones.forEach(grupo => {

    const nombres = [
      grupo[0].universityA,
      grupo[0].universityB
    ].sort();

    const coordsA = universidadesPorNombre[nombres[0]];
    const coordsB = universidadesPorNombre[nombres[1]];

    if (!coordsA || !coordsB) return;

    grupo.forEach((item, index) => {

      const desplazamiento =
        (index - (grupo.length - 1) / 2) * 0.12;

      const puntos = generarCurva(
        coordsA,
        coordsB,
        desplazamiento
      );

      item.visible.setLatLngs(puntos);
      item.hover.setLatLngs(puntos);

    });
  });
}

function dibujarLineasProgramas(programas, esErasmus = false) {
  programas.forEach(programa => {
    const universidades = esErasmus
      ? programa.universities.filter(uni => uni.atlantic === true)
      : programa.universities;

    for (let i = 0; i < universidades.length; i++) {
      for (let j = i + 1; j < universidades.length; j++) {
        const uniA = universidades[i];
        const uniB = universidades[j];

        const coordsA = universidadesPorNombre[uniA.name];
        const coordsB = universidadesPorNombre[uniB.name];

        if (!coordsA || !coordsB) {
          console.warn("University not found in universidades.json:", uniA.name, uniB.name);
          continue;
        }

        // Línea visible
        const linea = L.polyline(
            [
                [coordsA.lat, coordsA.lng],
                [coordsB.lat, coordsB.lng]
            ],
            {
                color: programa.color,
                  weight: 2,
                  opacity: 0.8,
                  dashArray: esErasmus ? "7 5" : null,
                pane: 'paneLineas'
            });

        linea.on('click', function () {
                    if (esErasmus) {
            openSidePanel({
              ...programa,
              type: "erasmusMundus"
            });
            return;
          }
          console.log("RAW PROGRAMA coordinators:", programa.coordinators);
          console.log("RAW PROGRAMA atlanticPartners:", programa.atlanticPartners);
          console.log("RAW PROGRAMA universities:", programa.universities);
          console.log("RAW PROGRAMA status:", programa.status);
          console.log("RAW PROGRAMA programmeType:", programa.programmeType);
          console.log("RAW PROGRAMA url:", programa.url);

          openSidePanel({
            type: "programme",
            name: programa.programName,
            status: programa.status || "",
            programmeType: programa.programmeType || "",
            coordinators: programa.coordinators || [],
            atlanticPartners: programa.atlanticPartners || programa.universities || [],
            url: programa.url || "",
            color: programa.color || "#475569"
          });
        });

        // Línea invisible (para hover)
        const lineaHover = L.polyline(
            [
                [coordsA.lat, coordsA.lng],
                [coordsB.lat, coordsB.lng]
            ],
            {
                color: programa.color,
                weight: 12,
                opacity: 0,
                pane: 'paneLineas'
            }
        );

        lineaHover.on('click', function () {
                    if (esErasmus) {
            openSidePanel({
              ...programa,
              type: "erasmusMundus"
            });
            return;
          }
          console.log("RAW PROGRAMA coordinators:", programa.coordinators);
          console.log("RAW PROGRAMA atlanticPartners:", programa.atlanticPartners);
          console.log("RAW PROGRAMA universities:", programa.universities);
          console.log("RAW PROGRAMA status:", programa.status);
          console.log("RAW PROGRAMA programmeType:", programa.programmeType);
          console.log("RAW PROGRAMA url:", programa.url);

          openSidePanel({
            type: "programme",
            name: programa.programName,
            status: programa.status || "",
            programmeType: programa.programmeType || "",
            coordinators: programa.coordinators || [],
            atlanticPartners: programa.atlanticPartners || programa.universities || [],
            url: programa.url || "",
            color: programa.color || "#475569"
          });
        });

        const listadoUniversidades = universidades
            .map(uni => `${uni.name} — ${uni.role}`)
            .join('<br>');

        lineaHover.bindTooltip(`
          <strong>${esErasmus ? programa.acronym + " – " : ""}${programa.programName}</strong><br><br>
          ${listadoUniversidades}
        `, {
          sticky: true
        });

            lineaHover.on('click', function () {
                        if (esErasmus) {
            openSidePanel({
              ...programa,
              type: "erasmusMundus"
            });
            return;
          }
            openSidePanel({
              type: "programme",
              name: programa.programName,
              status: programa.status || "",
              programmeType: programa.programmeType || "",
              coordinators: programa.coordinators || [],
              atlanticPartners: programa.atlanticPartners || [],
              url: programa.url || "",
              color: programa.color || "#475569"
            });
          });

        linea.addTo(map);
        lineaHover.addTo(map);

        console.log("Programme line:", programa.programName);

        const listaLineas = esErasmus
          ? lineasErasmusMundus
          : lineasProgramas;

        listaLineas.push({
          visible: linea,
          hover: lineaHover,
          universityA: uniA.name,
          universityB: uniB.name,
          programmeName: programa.programName,
          acronym: programa.acronym || "",
          status: programa.status || "",
          programmeType: programa.programmeType || "",
          coordinators: programa.coordinators || [],
          atlanticPartners: programa.atlanticPartners || programa.universities || [],
          url: programa.url || "",
          color: programa.color || "#475569"
        });
      }
    }
  });
}

// Cargar universidades y Erasmus Mundus
Promise.all([
  fetch('data/universidades.json')
    .then(response => response.json()),
  fetch('data/erasmus_mundus.json')
    .then(response => response.json())
])
  .then(([universidades, erasmusMundus]) => {

    programasErasmusMundus = erasmusMundus;

    // Vincular Erasmus Mundus con las universidades atlánticas
    programasErasmusMundus.forEach(programa => {
      programa.universities.forEach(uni => {

        if (uni.atlantic === true) {

          if (!erasmusPorUniversidad[uni.name]) {
            erasmusPorUniversidad[uni.name] = [];
          }

          erasmusPorUniversidad[uni.name].push({
            ...programa,
            role: uni.role
          });

        }
      });
    });

    // Rellenar desplegable Erasmus Mundus
    [...programasErasmusMundus]
      .sort((a, b) => a.acronym.localeCompare(b.acronym))
      .forEach(programa => {
        const option = document.createElement('option');

        option.value = programa.acronym;
        option.textContent = `● ${programa.acronym} – ${programa.programName}`;
        option.style.color = programa.color;

        erasmusMundusSelect.appendChild(option);
      });

    const alianzasUnicas = new Set();
    const programasUnicos = new Set();
    const regionesUnicas = new Map();
    const paisesUnicos = new Set();

    universidades.forEach(universidad => {

      const alianza = universidad.alianza && universidad.alianza.trim() !== ""
        ? universidad.alianza
        : "Without European Alliance";

      const color = obtenerColorAlianza(universidad.alianza);

      const punto = L.circleMarker([universidad.lat, universidad.lng], {
        radius: 8,
        fillColor: color,
        color: "#ffffff",
        weight: 1.5,
        fillOpacity: 0.9,
        pane: 'paneNodos'
      });

      universidadesPorNombre[universidad.nombre] = {
        lat: universidad.lat,
        lng: universidad.lng
      }; 

      punto.bindTooltip(`
        <strong>${universidad.nombre}</strong><br>
        ${universidad.region}, ${universidad.pais}<br>
        Alliance: ${alianza}
      `);

      punto.on('click', function () {
        openSidePanel({
          type: "university",
          name: universidad.nombre,
          region: universidad.region,
          country: universidad.pais,
          allianceName: universidad.alianza && universidad.alianza.trim() !== "" ? universidad.alianza : null,
          allianceColor: obtenerColorAlianza(universidad.alianza),
          allianceUrl: universidad.alianza_url || null,
          programmes: universidad.programmes || [],
          erasmusMundus: erasmusPorUniversidad[universidad.nombre] || []
        });
      });

      punto.addTo(map);
      punto.bringToFront();

      marcadoresUniversidades.push({
        marker: punto,
        name: universidad.nombre,
        alianza: alianza,
        pais: universidad.pais,
        region: universidad.nuts,
        programmes: universidad.programmes || [],
        erasmusMundus: erasmusPorUniversidad[universidad.nombre] || []
      });

      paisesUnicos.add(universidad.pais);

        if (universidad.nuts && universidad.region) {
        regionesUnicas.set(universidad.nuts, universidad.region);
        }

        alianzasUnicas.add(alianza);

        if (universidad.programmes && universidad.programmes.length > 0) {
          universidad.programmes.forEach(p => {
            if (p.name) {
              programasUnicos.add(p.name);
            }
          });
        }
    });

    // Ordenar alianzas
    const alianzasOrdenadas = Array.from(alianzasUnicas)
      .sort((a, b) => a.localeCompare(b));

    // Rellenar desplegable
    alianzasOrdenadas.forEach(alianza => {
      const option = document.createElement('option');
      option.value = alianza;
      option.textContent = `● ${alianza}`;

      // color de la opción
      option.style.color = obtenerColorAlianza(alianza);

      alianzaSelect.appendChild(option);
    });

    // Sort countries
    const paisesOrdenados = Array.from(paisesUnicos)
    .sort((a, b) => a.localeCompare(b));

    // Fill country dropdown
    paisesOrdenados.forEach(pais => {
    const option = document.createElement('option');
    option.value = pais;
    option.textContent = pais;
    paisSelect.appendChild(option);
    });

    // Sort regions
    const regionesOrdenadas = Array.from(regionesUnicas.entries())
    .sort((a, b) => a[1].localeCompare(b[1]));

    // Fill region dropdown
    regionesOrdenadas.forEach(([nuts, nombreRegion]) => {
    const option = document.createElement('option');
    option.value = nuts;
    option.textContent = nombreRegion;
    regionSelect.appendChild(option);
    });

    // Sort programas
    const programasOrdenados = Array.from(programasUnicos)
    .sort((a, b) => a.localeCompare(b));

    // Activar filtro
    console.log("alianzaSelect:", alianzaSelect);
    console.log("programaSelect:", programaSelect);
    console.log("paisSelect:", paisSelect);
    console.log("regionSelect:", regionSelect);

    if (alianzaSelect) alianzaSelect.addEventListener('change', aplicarFiltro);
    if (programaSelect) programaSelect.addEventListener('change', aplicarFiltro);
    if (erasmusMundusSelect) erasmusMundusSelect.addEventListener('change', aplicarFiltro);
    if (paisSelect) paisSelect.addEventListener('change', aplicarFiltro);
    if (regionSelect) regionSelect.addEventListener('change', aplicarFiltro);

    fetch('data/programas.json')
      .then(response => response.json())
      .then(programas => {
        programas.forEach(programa => {
          if (programa.programName && programa.color) {
            coloresPorPrograma[programa.programName] = programa.color;
          }
        });

        programasOrdenados.forEach(programa => {
          const option = document.createElement('option');
          option.value = programa;
          option.textContent = `● ${programa}`;
          option.style.color = coloresPorPrograma[programa] || "#000";
          programaSelect.appendChild(option);
        });

        // Evitar duplicar conexiones de programas compartidos
        const programasSinDuplicados = programas.filter(programa =>
          !programasErasmusMundus.some(erasmus =>
            erasmus.programName === programa.programName
          )
        );

        dibujarLineasProgramas(programasSinDuplicados);
        dibujarLineasProgramas(programasErasmusMundus, true);
        
        // Separar las conexiones superpuestas
        separarLineasSuperpuestas();

        if (universitiesMode.classList.contains('active')) {
          aplicarFiltro();
        } else {
          marcadoresUniversidades.forEach(item => {
            map.removeLayer(item.marker);
          });

          [...lineasProgramas, ...lineasErasmusMundus].forEach(item => {
            map.removeLayer(item.visible);
            map.removeLayer(item.hover);
          });
        }
      })
      .catch(error => {
        console.error('Error loading programas.json:', error);
      });

  })
  .catch(error => {
    console.error('Error al cargar universidades:', error);


  });

  // CoVE sector colours

const coveSectorColors = {
  "Agri-food": "#65a30d",
  "Advanced manufacturing": "#475569",
  "Digital technologies": "#2563eb",
  "Renewable energy": "#0891b2",
  "Green transition": "#059669",
  "Accessibility and inclusion": "#9333ea",
  "Multisectoral": "#9ca3af"
};

function getCoveSectorColor(sector) {
  return coveSectorColors[sector] || "#94a3b8";
}

  fetch('data/coves.json')
  .then(response => response.json())
  .then(coves => {
    coves.forEach(cove => {
  const punto = L.circleMarker([cove.lat, cove.lng], {
    radius: 8,
    fillColor: getCoveSectorColor(cove.sector),    color: "#ffffff",
    weight: 1.5,
    fillOpacity: 0.9
  });

  punto.bindTooltip(`
    <strong>${cove.name}</strong><br>
    ${cove.region}, ${cove.country}
  `);

  // Abrir panel informativo del CoVE

  punto.on('click', function () {
    openSidePanel({
      type: "cove",
      name: cove.name,
      country: cove.country,
      region: cove.region,
      sector: cove.sector || "",
      website: cove.website || ""
    });
  });

  marcadoresCoves.push({
    marker: punto,
    name: cove.name,
    country: cove.country,
    region: cove.region,
    sector: cove.sector || "",
    website: cove.website || ""
  });
});
    const sectoresUnicos = new Set();
    const regionesCoveUnicas = new Set();
    const paisesCoveUnicos = new Set();

    coves.forEach(cove => {
      if (cove.sector && cove.sector.trim() !== "") {
        sectoresUnicos.add(cove.sector);
      }

      if (cove.region && cove.region.trim() !== "") {
        regionesCoveUnicas.add(cove.region);
      }

      if (cove.country && cove.country.trim() !== "") {
        paisesCoveUnicos.add(cove.country);
      }
    });

    Array.from(sectoresUnicos)
      .sort((a, b) => a.localeCompare(b))
      .forEach(sector => {
        const option = document.createElement('option');
        option.value = sector;
        option.textContent = sector;
        option.style.color = getCoveSectorColor(option.value);
        coveSectorSelect.appendChild(option);
      });

    Array.from(regionesCoveUnicas)
      .sort((a, b) => a.localeCompare(b))
      .forEach(region => {
        const option = document.createElement('option');
        option.value = region;
        option.textContent = region;
        coveRegionSelect.appendChild(option);
      });

    Array.from(paisesCoveUnicos)
      .sort((a, b) => a.localeCompare(b))
      .forEach(country => {
        const option = document.createElement('option');
        option.value = country;
        option.textContent = country;
        coveCountrySelect.appendChild(option);
     });

    // Activar filtros CoVE
    coveCountrySelect.addEventListener('change', aplicarFiltroCoves);
    coveRegionSelect.addEventListener('change', aplicarFiltroCoves);
    coveSectorSelect.addEventListener('change', aplicarFiltroCoves);

    if (covesMode.classList.contains('active')) {
      aplicarFiltroCoves();
    }
  })
  .catch(error => {
    console.error('Error loading coves.json:', error);
  });
