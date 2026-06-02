const CATEGORY_STYLES = {
  saturee: {
    color: "#d84b3e",
    fillColor: "#d84b3e",
    label: "Zone saturee"
  },
  intermediaire: {
    color: "#ee9b39",
    fillColor: "#ee9b39",
    label: "Zone intermediaire"
  },
  opportunite: {
    color: "#4ca96b",
    fillColor: "#4ca96b",
    label: "Zone d'opportunite"
  }
};

const detailTitle = document.getElementById("detail-title");
const detailContent = document.getElementById("detail-content");
const filterButtons = Array.from(document.querySelectorAll(".filter-button"));
const zoneCounter = document.getElementById("zone-counter");
const zoneList = document.getElementById("zone-list");
const zoneListCount = document.getElementById("zone-list-count");
const resetMapButton = document.getElementById("reset-map-button");
const printMapButton = document.getElementById("print-map-button");
const summaryTotal = document.getElementById("summary-total");
const summarySaturee = document.getElementById("summary-saturee");
const summaryIntermediaire = document.getElementById("summary-intermediaire");
const summaryOpportunite = document.getElementById("summary-opportunite");

const map = L.map("map", {
  zoomControl: true,
  scrollWheelZoom: true
}).setView([46.603354, 1.888334], 6);

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
}).addTo(map);

const metropolitanBounds = L.latLngBounds(
  [41.2, -5.7],
  [51.5, 9.8]
);

map.fitBounds(metropolitanBounds, {
  padding: [20, 20]
});

let activeMarker = null;
let activeFilter = "all";
const zoneEntries = [];
const categoryCounts = TOURISM_ZONES.reduce((counts, zone) => {
  counts.total += 1;
  counts[zone.category] += 1;
  return counts;
}, { total: 0, saturee: 0, intermediaire: 0, opportunite: 0 });

function getMarkerOptions(category) {
  const style = CATEGORY_STYLES[category];

  return {
    radius: 10,
    color: style.color,
    fillColor: style.fillColor,
    fillOpacity: 0.8,
    weight: 2,
    opacity: 0.95
  };
}

function highlightMarker(marker, category) {
  const style = CATEGORY_STYLES[category];

  marker.setStyle({
    radius: 15,
    color: style.color,
    fillColor: style.fillColor,
    fillOpacity: 1,
    weight: 4,
    opacity: 1
  });

  marker.bringToFront();
}

function resetMarker(marker, category) {
  marker.setStyle(getMarkerOptions(category));
}

function resetDetailPanel() {
  detailTitle.textContent = "Aucune zone selectionnee";
  detailContent.className = "detail-content empty-state";
  detailContent.innerHTML = "<p>Cliquez sur une zone pour afficher les details.</p>";
}

function updateSummary() {
  summaryTotal.textContent = `${categoryCounts.total} zones analysees`;
  summarySaturee.textContent = `${categoryCounts.saturee} zones saturees`;
  summaryIntermediaire.textContent = `${categoryCounts.intermediaire} zones intermediaires`;
  summaryOpportunite.textContent = `${categoryCounts.opportunite} zones d'opportunite`;
}

function getFilteredZones() {
  if (activeFilter === "all") {
    return TOURISM_ZONES;
  }

  return TOURISM_ZONES.filter((zone) => zone.category === activeFilter);
}

function getCategoryLabel(category) {
  return CATEGORY_STYLES[category].label;
}

function getPopupContent(zone) {
  return `
    <div class="map-popup">
      <p class="map-popup__title">${zone.name}</p>
      <div class="map-popup__meta">
        <span><strong>Categorie :</strong> ${getCategoryLabel(zone.category)}</span>
        <span><strong>Rendement :</strong> ${zone.averageYield}</span>
        <span><strong>Saisonnalite :</strong> ${zone.seasonality}</span>
      </div>
    </div>
  `;
}

function updateCounters(visibleCount) {
  zoneCounter.textContent = `${visibleCount} zone${visibleCount > 1 ? "s" : ""} affichee${visibleCount > 1 ? "s" : ""}`;
  zoneListCount.textContent = String(visibleCount);
}

function setActiveZone(zone, marker, options = {}) {
  if (activeMarker) {
    resetMarker(activeMarker.marker, activeMarker.zone.category);
  }

  activeMarker = { zone, marker };
  highlightMarker(marker, zone.category);
  renderDetail(zone);
  renderZoneList(getFilteredZones());

  if (options.centerMap !== false) {
    map.flyTo([zone.latitude, zone.longitude], Math.max(map.getZoom(), 7), {
      animate: false
    });
  }
}

function renderZoneList(zones) {
  if (zones.length === 0) {
    zoneList.innerHTML = '<p class="zone-list-empty">Aucune zone ne correspond a ce filtre.</p>';
    return;
  }

  zoneList.innerHTML = zones
    .map((zone) => {
      const isSelected = activeMarker && activeMarker.zone.id === zone.id;
      return `
        <button
          class="zone-list-item${isSelected ? " is-selected" : ""}"
          type="button"
          data-zone-id="${zone.id}"
        >
          <span class="zone-list-item__dot" style="background:${CATEGORY_STYLES[zone.category].color}"></span>
          <span class="zone-list-item__name">${zone.name}</span>
        </button>
      `;
    })
    .join("");

  Array.from(zoneList.querySelectorAll(".zone-list-item")).forEach((button) => {
    button.addEventListener("click", () => {
      const entry = zoneEntries.find((item) => item.zone.id === button.dataset.zoneId);
      if (!entry) {
        return;
      }

      setActiveZone(entry.zone, entry.marker);
    });
  });
}

function applyFilter(filter) {
  activeFilter = filter;
  const visibleZones = getFilteredZones();

  filterButtons.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.filter === filter);
  });

  zoneEntries.forEach((entry) => {
    const shouldShow = filter === "all" || entry.zone.category === filter;

    if (shouldShow) {
      entry.marker.addTo(map);
    } else {
      entry.marker.remove();
    }
  });

  if (activeMarker && !visibleZones.some((zone) => zone.id === activeMarker.zone.id)) {
    resetMarker(activeMarker.marker, activeMarker.zone.category);
    activeMarker = null;
    resetDetailPanel();
  }

  renderZoneList(visibleZones);
  updateCounters(visibleZones.length);
}

function resetMapView() {
  if (activeMarker) {
    resetMarker(activeMarker.marker, activeMarker.zone.category);
  }

  activeMarker = null;
  resetDetailPanel();
  applyFilter("all");
  map.fitBounds(metropolitanBounds, {
    padding: [20, 20]
  });
}

function renderDetail(zone) {
  const categoryLabel = getCategoryLabel(zone.category);

  detailTitle.textContent = zone.name;
  detailContent.classList.remove("empty-state");

  detailContent.innerHTML = `
    <div class="detail-layout">
      <section class="detail-summary">
        <div class="detail-badge-row">
          <span class="detail-category category-${zone.category}">${categoryLabel}</span>
        </div>

        <div class="detail-section">
          <h3 class="detail-section__heading">Chiffres cles</h3>
          <div class="detail-metrics">
            <div class="detail-card">
              <p class="detail-card__label">Lits touristiques estimes</p>
              <p class="detail-card__value">${zone.estimatedBeds}</p>
            </div>
            <div class="detail-card">
              <p class="detail-card__label">Nuitees touristiques estimees</p>
              <p class="detail-card__value">${zone.touristNights}</p>
            </div>
            <div class="detail-card">
              <p class="detail-card__label">Rendement locatif moyen</p>
              <p class="detail-card__value">${zone.averageYield}</p>
            </div>
            <div class="detail-card">
              <p class="detail-card__label">Saisonnalite</p>
              <p class="detail-card__value">${zone.seasonality}</p>
            </div>
          </div>
        </div>
      </section>

      <section class="detail-section">
        <h3 class="detail-section__heading">Analyse de la zone</h3>
        <article class="analysis-card">
          <h4 class="analysis-card__title">Pression reglementaire</h4>
          <p class="analysis-card__text">${zone.regulatoryPressure}</p>
        </article>
        <article class="analysis-card">
          <h4 class="analysis-card__title">Pression de marche</h4>
          <p class="analysis-card__text">${zone.marketPressure}</p>
        </article>
        <article class="analysis-card">
          <h4 class="analysis-card__title">Interpretation</h4>
          <p class="analysis-card__text">${zone.interpretation}</p>
        </article>
        <article class="analysis-card">
          <h4 class="analysis-card__title">Risques principaux</h4>
          <p class="analysis-card__text">${zone.risks}</p>
        </article>
        <article class="analysis-card">
          <h4 class="analysis-card__title">Opportunite</h4>
          <p class="analysis-card__text">${zone.opportunity}</p>
        </article>
        <article class="analysis-card">
          <h4 class="analysis-card__title">Recommandation</h4>
          <p class="analysis-card__text">${zone.recommendation}</p>
        </article>
      </section>
    </div>
  `;
}

TOURISM_ZONES.forEach((zone) => {
  const marker = L.circleMarker([zone.latitude, zone.longitude], getMarkerOptions(zone.category)).addTo(map);

  marker.bindPopup(getPopupContent(zone), {
    closeButton: false,
    offset: [0, -4]
  });

  marker.on("mouseover", () => {
    marker.openPopup();
  });

  marker.on("mouseout", () => {
    marker.closePopup();
  });

  marker.on("click", () => {
    setActiveZone(zone, marker, { centerMap: false });
  });

  zoneEntries.push({ zone, marker });
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    applyFilter(button.dataset.filter);
  });
});

resetMapButton.addEventListener("click", () => {
  resetMapView();
});

printMapButton.addEventListener("click", () => {
  window.print();
});

updateSummary();
renderZoneList(TOURISM_ZONES);
updateCounters(TOURISM_ZONES.length);
