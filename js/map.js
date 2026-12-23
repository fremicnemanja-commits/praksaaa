// Leaflet mapa: numerisani markeri i linija koja ih povezuje redom putovanja.
const Mapa = (() => {
  let mapa = null;
  let sloj = null;
  const markeri = new Map();

  function pokreni(naPoruku) {
    if (typeof L === "undefined") {
      naPoruku("Mapa nije učitana. Proveri internet vezu i osveži stranicu.");
      return;
    }
    mapa = L.map("mapa").setView([45.5, 17], 5);
    const plocice = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>'
    }).addTo(mapa);
    plocice.on("tileerror", () => naPoruku("Deo mape nije učitan. Proveri internet vezu."));
    plocice.on("tileload", () => naPoruku(""));
    sloj = L.layerGroup().addTo(mapa);
    // Leaflet mora da zna kada se promeni veličina okvira (npr. okretanje telefona).
    new ResizeObserver(() => mapa.invalidateSize()).observe(document.getElementById("mapa"));
  }

  function ikona(broj, aktivan) {
    return L.divIcon({
      className: `marker-okvir${aktivan ? " aktivan" : ""}`,
      html: `<span class="broj">${broj}</span>`,
      iconSize: [30, 30],
      iconAnchor: [15, 15]
    });
  }

  function prikazi(destinacije, aktivniId, naKlik) {
    if (!mapa) return;
    sloj.clearLayers();
    markeri.clear();
    const tacke = destinacije.map((d) => [d.lat, d.lon]);
    if (tacke.length > 1) {
      L.polyline(tacke, { color: "#c2410c", weight: 3, dashArray: "8 8", interactive: false }).addTo(sloj);
    }
    destinacije.forEach((d, i) => {
      const oznaka = `${i + 1}. ${d.naziv}`;
      const natpis = document.createElement("span");
      natpis.textContent = oznaka;
      const marker = L.marker([d.lat, d.lon], {
        icon: ikona(i + 1, d.id === aktivniId),
        alt: oznaka,
        zIndexOffset: d.id === aktivniId ? 1000 : 0
      }).bindTooltip(natpis, { direction: "top", offset: [0, -14] });
      marker.on("click", () => naKlik(d.id));
      marker.addTo(sloj);
      markeri.set(d.id, marker);
    });
  }

  function obuhvatiSve(destinacije) {
    if (!mapa || !destinacije.length) return;
    mapa.fitBounds(destinacije.map((d) => [d.lat, d.lon]), { padding: [40, 40], maxZoom: 10 });
  }

  function pokaziNa(id) {
    const marker = markeri.get(id);
    if (marker) mapa.panTo(marker.getLatLng());
  }

  return { pokreni, prikazi, obuhvatiSve, pokaziNa };
})();
