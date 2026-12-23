# Destinacije na mapi sa vremenskom prognozom

Web aplikacija za planiranje putovanja. Dodaješ mesta i datume boravka, vidiš ih
na mapi povezana redosledom putovanja i za svako mesto dobijaš prognozu po danima.

Napravljena je u HTML-u, CSS-u i čistom JavaScript-u. Nema backend, instalaciju
paketa ni API ključeve.

## Pokretanje

Potrebni su internet veza i [Python 3](https://www.python.org/downloads/).

1. Otvori terminal u folderu projekta (tamo gde je `index.html`).
2. Pokreni lokalni server:

   ```
   python -m http.server 8000
   ```

3. U pregledaču otvori <http://localhost:8000>.
4. Server se zaustavlja sa `Ctrl + C`.

Ako je port 8000 zauzet, upiši drugi broj, npr. `8080`, i u komandi i u adresi.
Umesto Python-a može i Node.js: `npx http-server -p 8000`.

Nemoj otvarati `index.html` dvoklikom (`file://`), jer OpenStreetMap tada može
da odbije prikaz mape.

## Korišćenje

1. Upiši naziv mesta, pritisni **Pretraži** ili Enter i izaberi rezultat.
2. Unesi datum dolaska i odlaska, pa klikni **Dodaj destinaciju**.
3. Klikni na marker ili karticu da vidiš prognozu za svaki dan boravka.
4. Dugmad **Izmeni** i **Obriši** su na svakoj kartici.

Destinacije se čuvaju u pregledaču (localStorage), pa ostaju i posle osvežavanja.
Vezane su za taj pregledač i za tu adresu, uključujući i broj porta.

## Dobro je znati

- Prognoza postoji za danas i narednih 15 dana (ukupno 16). Za kasnije datume
  piše „Prognoza još nije dostupna“.
- Dani se računaju po lokalnom vremenu destinacije.
- Pretraga šalje najviše jedan zahtev u sekundi, a rezultati se pamte.
- Nova destinacija ne može da ima datum dolaska u prošlosti.

## Struktura

| Fajl | Namena |
| --- | --- |
| `index.html` | struktura stranice |
| `css/style.css` | izgled za telefon i računar |
| `js/wmo.js` | WMO kodovi vremena na srpskom |
| `js/storage.js` | čuvanje u localStorage |
| `js/api.js` | pozivi ka Nominatim i Open-Meteo |
| `js/map.js` | Leaflet mapa, markeri i linija |
| `js/app.js` | forma, lista, prognoza i poruke |

## Izvori podataka

- Mapa i pretraga: [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (Nominatim)
- Vremenska prognoza: [Open-Meteo](https://open-meteo.com/)
- Prikaz mape: [Leaflet](https://leafletjs.com/)
