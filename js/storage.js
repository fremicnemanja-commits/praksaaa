// Čitanje i čuvanje u localStorage. Pregledač može da ga zabrani ili napuni,
// zato nijedna funkcija ne baca grešku.
const Skladiste = (() => {
  const KLJUC = "destinacije";
  const DATUM = /^\d{4}-\d{2}-\d{2}$/;

  function citaj(kljuc, podrazumevano) {
    try {
      const vrednost = JSON.parse(localStorage.getItem(kljuc));
      return vrednost === null ? podrazumevano : vrednost;
    } catch {
      return podrazumevano;
    }
  }

  function pisi(kljuc, vrednost) {
    try {
      localStorage.setItem(kljuc, JSON.stringify(vrednost));
      return true;
    } catch {
      return false;
    }
  }

  function ispravna(d) {
    return Boolean(d) && typeof d.id === "string" && typeof d.naziv === "string" &&
      Number.isFinite(d.lat) && Number.isFinite(d.lon) &&
      DATUM.test(d.dolazak) && DATUM.test(d.odlazak) && d.dolazak <= d.odlazak;
  }

  function ucitajDestinacije() {
    const podaci = citaj(KLJUC, []);
    return Array.isArray(podaci) ? podaci.filter(ispravna) : [];
  }

  return {
    citaj,
    pisi,
    ucitajDestinacije,
    sacuvajDestinacije: (destinacije) => pisi(KLJUC, destinacije)
  };
})();
