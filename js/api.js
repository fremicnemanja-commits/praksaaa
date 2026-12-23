// Pozivi ka spoljnim servisima: Nominatim (pretraga) i Open-Meteo (prognoza).
const Api = (() => {
  const RAZMAK_MS = 1100;             // Nominatim: najviše 1 zahtev u sekundi
  const ISTEK_MS = 15000;
  const KES_PRETRAGE = "kes-pretrage";
  const NAJVISE_U_KESU = 50;
  const POSLEDNJI_ZAHTEV = "nominatim-poslednji";
  const TRAJANJE_PROGNOZE_MS = 30 * 60 * 1000;

  const kesPrognoze = new Map();
  let poslednjiZahtev = 0;
  let red = Promise.resolve();

  async function preuzmi(url) {
    const prekid = new AbortController();
    const tajmer = setTimeout(() => prekid.abort(), ISTEK_MS);
    try {
      const odgovor = await fetch(url, { signal: prekid.signal });
      if (!odgovor.ok) throw new Error(`HTTP ${odgovor.status}`);
      return await odgovor.json();
    } finally {
      clearTimeout(tajmer);
    }
  }

  // Zahtevi idu jedan za drugim. Vreme poslednjeg se čuva i u localStorage,
  // da ograničenje važi i posle osvežavanja stranice.
  function saRazmakom(posao) {
    const rezultat = red.then(async () => {
      const sada = Date.now();
      const sacuvano = Number(Skladiste.citaj(POSLEDNJI_ZAHTEV, 0)) || 0;
      const poslednji = Math.max(poslednjiZahtev, Math.min(sacuvano, sada));
      const cekanje = poslednji + RAZMAK_MS - sada;
      if (cekanje > 0) await new Promise((r) => setTimeout(r, cekanje));
      poslednjiZahtev = Date.now();
      Skladiste.pisi(POSLEDNJI_ZAHTEV, poslednjiZahtev);
      return posao();
    });
    red = rezultat.catch(() => {});
    return rezultat;
  }

  // Za deo mesta OpenStreetMap ima srpski naziv samo na ćirilici.
  const SLOVA = {
    а: "a", б: "b", в: "v", г: "g", д: "d", ђ: "đ", е: "e", ж: "ž", з: "z", и: "i",
    ј: "j", к: "k", л: "l", љ: "lj", м: "m", н: "n", њ: "nj", о: "o", п: "p", р: "r",
    с: "s", т: "t", ћ: "ć", у: "u", ф: "f", х: "h", ц: "c", ч: "č", џ: "dž", ш: "š"
  };

  function uLatinicu(tekst) {
    return tekst.replace(/[\u0400-\u04FF]/g, (slovo) => {
      const malo = slovo.toLowerCase();
      const zamena = SLOVA[malo];
      if (!zamena) return slovo;
      return slovo === malo ? zamena : zamena[0].toUpperCase() + zamena.slice(1);
    });
  }

  async function pretrazi(upit) {
    const kljuc = upit.trim().replace(/\s+/g, " ").toLowerCase();
    const kes = Skladiste.citaj(KES_PRETRAGE, []);
    const unosi = Array.isArray(kes) ? kes : [];
    const pogodak = unosi.find((u) => u.kljuc === kljuc);
    if (pogodak) return pogodak.rezultati;

    const parametri = new URLSearchParams({
      q: kljuc,
      format: "jsonv2",
      limit: "5",
      "accept-language": "sr-Latn,sr,en"
    });
    const podaci = await saRazmakom(() =>
      preuzmi(`https://nominatim.openstreetmap.org/search?${parametri}`));

    const rezultati = podaci.map((m) => {
      const opis = uLatinicu(m.display_name);
      return {
        naziv: uLatinicu(m.name || "") || opis.split(",")[0],
        opis,
        lat: Number(m.lat),
        lon: Number(m.lon)
      };
    });
    Skladiste.pisi(KES_PRETRAGE, [{ kljuc, rezultati }, ...unosi].slice(0, NAJVISE_U_KESU));
    return rezultati;
  }

  // Vraća mapu: "GGGG-MM-DD" → podaci za taj dan, po lokalnom vremenu destinacije.
  async function prognoza(lat, lon) {
    const kljuc = `${lat},${lon}`;
    const kes = kesPrognoze.get(kljuc);
    if (kes && Date.now() - kes.vreme < TRAJANJE_PROGNOZE_MS) return kes.dani;

    const parametri = new URLSearchParams({
      latitude: lat,
      longitude: lon,
      daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max",
      wind_speed_unit: "kmh",
      timezone: "auto",
      forecast_days: "16"
    });
    const { daily } = await preuzmi(`https://api.open-meteo.com/v1/forecast?${parametri}`);

    const dani = new Map();
    daily.time.forEach((datum, i) => {
      dani.set(datum, {
        kod: daily.weather_code[i],
        maks: daily.temperature_2m_max[i],
        min: daily.temperature_2m_min[i],
        padavine: daily.precipitation_probability_max[i],
        vetar: daily.wind_speed_10m_max[i]
      });
    });
    kesPrognoze.set(kljuc, { vreme: Date.now(), dani });
    return dani;
  }

  return { pretrazi, prognoza };
})();
