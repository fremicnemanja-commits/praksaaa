// Povezuje formu, listu, mapu i prikaz prognoze.
(() => {
  const el = (id) => document.getElementById(id);
  const DANA_PROGNOZE = 16; // Open-Meteo: danas i narednih 15 dana

  let destinacije = sortiraj(Skladiste.ucitajDestinacije());
  let izabranoMesto = null;
  let idIzmene = null;
  let aktivniId = null;
  let brojPrikaza = 0; // da zakasneli odgovor ne prepiše noviji izbor

  // ---------- Pomoćne funkcije ----------

  function napravi(oznaka, klasa, tekst) {
    const e = document.createElement(oznaka);
    if (klasa) e.className = klasa;
    if (tekst !== undefined) e.textContent = tekst;
    return e;
  }

  function poruka(okvir, tekst, vrsta = "", ponovi = null) {
    okvir.replaceChildren();
    if (!tekst) return;
    const p = napravi("div", `poruka ${vrsta}`.trim(), tekst);
    if (ponovi) {
      const dugme = napravi("button", "", "Pokušaj ponovo");
      dugme.type = "button";
      dugme.addEventListener("click", ponovi);
      p.append(dugme);
    }
    okvir.append(p);
  }

  function sortiraj(lista) {
    return [...lista].sort((a, b) =>
      a.dolazak.localeCompare(b.dolazak) || a.odlazak.localeCompare(b.odlazak));
  }

  function danas() {
    const d = new Date();
    const dva = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${dva(d.getMonth() + 1)}-${dva(d.getDate())}`;
  }

  // Datumi se računaju u UTC-u da letnje/zimsko vreme ne pomeri dan.
  function dodajDane(iso, broj) {
    const d = new Date(`${iso}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + broj);
    return d.toISOString().slice(0, 10);
  }

  const DANI = ["nedelja", "ponedeljak", "utorak", "sreda", "četvrtak", "petak", "subota"];

  function datumTekst(iso) {
    const [g, m, d] = iso.split("-").map(Number);
    return `${d}. ${m}. ${g}.`;
  }

  function datumSaDanom(iso) {
    return `${DANI[new Date(`${iso}T00:00:00Z`).getUTCDay()]},\n${datumTekst(iso)}`;
  }

  function raspon(od, doDatuma) {
    return od === doDatuma ? datumTekst(od) : `${datumTekst(od)} – ${datumTekst(doDatuma)}`;
  }

  // ---------- Pretraga ----------

  async function pretrazi() {
    const upit = el("upit").value.trim();
    const okvir = el("pretraga-poruka");
    el("rezultati").replaceChildren();
    if (!upit) {
      poruka(okvir, "Upiši naziv mesta.", "greska");
      return;
    }
    el("dugme-pretraga").disabled = true;
    poruka(okvir, "Tražim mesto…", "ucitavanje");
    try {
      const rezultati = await Api.pretrazi(upit);
      if (rezultati.length) {
        poruka(okvir, "Izaberi jedan od rezultata:");
        prikaziRezultate(rezultati);
      } else {
        poruka(okvir, `Mesto „${upit}“ nije pronađeno. Proveri naziv i pokušaj ponovo.`, "greska");
      }
    } catch (greska) {
      console.error(greska);
      poruka(okvir, "Greška mreže: pretraga nije uspela. Proveri internet vezu.", "greska", pretrazi);
    } finally {
      el("dugme-pretraga").disabled = false;
    }
  }

  function prikaziRezultate(rezultati) {
    el("rezultati").replaceChildren(...rezultati.map((mesto) => {
      const li = napravi("li");
      const dugme = napravi("button");
      dugme.type = "button";
      dugme.append(napravi("strong", "", mesto.naziv), napravi("small", "", mesto.opis));
      dugme.addEventListener("click", () => {
        izaberiMesto(mesto);
        el("rezultati").replaceChildren();
        poruka(el("pretraga-poruka"), "");
        poruka(el("forma-poruka"), "");
        el("dolazak").focus();
      });
      li.append(dugme);
      return li;
    }));
  }

  function izaberiMesto(mesto) {
    izabranoMesto = mesto;
    el("izabrano").hidden = !mesto;
    el("izabrano").textContent = mesto ? `Izabrano: ${mesto.opis || mesto.naziv}` : "";
  }

  // ---------- Dodavanje i izmena ----------

  function proveri() {
    const dolazak = el("dolazak").value;
    const odlazak = el("odlazak").value;
    const stara = destinacije.find((d) => d.id === idIzmene);
    if (!izabranoMesto) return ["Prvo pretraži mesto i izaberi jedan od rezultata.", "upit"];
    if (!dolazak) return ["Unesi ispravan datum dolaska.", "dolazak"];
    if (!odlazak) return ["Unesi ispravan datum odlaska.", "odlazak"];
    if (odlazak < dolazak) return ["Datum odlaska ne sme biti pre datuma dolaska.", "odlazak"];
    if (dolazak < danas() && dolazak !== stara?.dolazak) {
      return ["Datum dolaska ne sme biti u prošlosti.", "dolazak"];
    }
    return null;
  }

  function sacuvajFormu(dogadjaj) {
    dogadjaj.preventDefault();
    ["dolazak", "odlazak"].forEach((id) => el(id).removeAttribute("aria-invalid"));
    const greska = proveri();
    if (greska) {
      poruka(el("forma-poruka"), greska[0], "greska");
      if (greska[1] !== "upit") el(greska[1]).setAttribute("aria-invalid", "true");
      el(greska[1]).focus();
      return;
    }
    const nova = {
      id: idIzmene || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      naziv: izabranoMesto.naziv,
      opis: izabranoMesto.opis,
      lat: izabranoMesto.lat,
      lon: izabranoMesto.lon,
      dolazak: el("dolazak").value,
      odlazak: el("odlazak").value
    };
    destinacije = sortiraj([...destinacije.filter((d) => d.id !== nova.id), nova]);
    ocistiFormu();
    sacuvajPodatke();
    aktivniId = nova.id;
    osvezi();
    Mapa.obuhvatiSve(destinacije);
    prikaziPrognozu();
  }

  function sacuvajPodatke() {
    if (!Skladiste.sacuvajDestinacije(destinacije)) {
      poruka(el("forma-poruka"),
        "Pregledač nije dozvolio čuvanje. Promene će nestati kad zatvoriš stranicu.", "greska");
    }
  }

  function ocistiFormu() {
    idIzmene = null;
    izaberiMesto(null);
    el("forma-pretraga").reset();
    el("forma-boravak").reset();
    el("rezultati").replaceChildren();
    ["dolazak", "odlazak"].forEach((id) => el(id).removeAttribute("aria-invalid"));
    poruka(el("pretraga-poruka"), "");
    poruka(el("forma-poruka"), "");
    podesiGranice();
    el("naslov-unosa").textContent = "Nova destinacija";
    el("dugme-sacuvaj").textContent = "Dodaj destinaciju";
    el("dugme-otkazi").hidden = true;
  }

  function podesiGranice() {
    el("dolazak").min = danas();
    el("odlazak").min = el("dolazak").value || danas();
  }

  function pocniIzmenu(d) {
    ocistiFormu();
    idIzmene = d.id;
    izaberiMesto(d);
    el("dolazak").value = d.dolazak;
    el("odlazak").value = d.odlazak;
    podesiGranice();
    el("naslov-unosa").textContent = `Izmena: ${d.naziv}`;
    el("dugme-sacuvaj").textContent = "Sačuvaj izmene";
    el("dugme-otkazi").hidden = false;
    el("panel-unos").scrollIntoView({ block: "start" });
    el("dolazak").focus({ preventScroll: true });
  }

  function obrisi(d) {
    if (!confirm(`Obrisati destinaciju „${d.naziv}“ (${raspon(d.dolazak, d.odlazak)})?`)) return;
    destinacije = destinacije.filter((x) => x.id !== d.id);
    if (idIzmene === d.id) ocistiFormu();
    sacuvajPodatke();
    if (aktivniId === d.id) {
      aktivniId = null;
      prikaziPrognozu();
    }
    osvezi();
  }

  // ---------- Lista i mapa ----------

  function osvezi() {
    el("lista-prazna").hidden = destinacije.length > 0;
    el("lista").replaceChildren(...destinacije.map((d, i) => {
      const li = napravi("li", `kartica${d.id === aktivniId ? " aktivna" : ""}`);
      const telo = napravi("div", "kartica-telo");

      const izbor = napravi("button", "kartica-izbor");
      izbor.type = "button";
      izbor.setAttribute("aria-pressed", String(d.id === aktivniId));
      izbor.append(napravi("strong", "", d.naziv), napravi("span", "", raspon(d.dolazak, d.odlazak)));
      izbor.addEventListener("click", () => izaberi(d.id));

      const akcije = napravi("div", "kartica-akcije");
      const izmeni = napravi("button", "", "Izmeni");
      izmeni.type = "button";
      izmeni.setAttribute("aria-label", `Izmeni: ${d.naziv}`);
      izmeni.addEventListener("click", () => pocniIzmenu(d));
      const brisi = napravi("button", "obrisi", "Obriši");
      brisi.type = "button";
      brisi.setAttribute("aria-label", `Obriši: ${d.naziv}`);
      brisi.addEventListener("click", () => obrisi(d));
      akcije.append(izmeni, brisi);

      telo.append(izbor, akcije);
      li.append(napravi("span", "broj", i + 1), telo);
      return li;
    }));
    Mapa.prikazi(destinacije, aktivniId, izaberi);
  }

  async function izaberi(id) {
    aktivniId = id;
    osvezi();
    Mapa.pokaziNa(id);
    const panel = el("prognoza");
    const telefon = window.matchMedia("(max-width: 899px)").matches;
    const pomeri = () => panel.scrollIntoView({ block: telefon ? "start" : "nearest" });
    const ucitano = prikaziPrognozu();
    panel.focus({ preventScroll: true });
    pomeri();
    // Na telefonu je panel ispod liste i kratak dok se učitava, pa pomeramo i posle toga.
    await ucitano;
    if (telefon && aktivniId === id) pomeri();
  }

  // ---------- Prognoza ----------

  async function prikaziPrognozu() {
    const prikaz = ++brojPrikaza;
    const okvir = el("prognoza-sadrzaj");
    const d = destinacije.find((x) => x.id === aktivniId);
    if (!d) {
      el("naslov-prognoze").textContent = "Prognoza";
      okvir.replaceChildren(napravi("p", "tiho", "Izaberi destinaciju na mapi ili u listi da vidiš prognozu."));
      return;
    }
    el("naslov-prognoze").textContent = `Prognoza: ${d.naziv}, ${raspon(d.dolazak, d.odlazak)}`;

    // Ceo boravak je predaleko (uz dan rezerve za vremenske zone): zahtev nije potreban.
    if (d.dolazak > dodajDane(danas(), DANA_PROGNOZE)) {
      okvir.replaceChildren(nacrtajDane(d, new Map()));
      return;
    }
    poruka(okvir, "Učitavam prognozu…", "ucitavanje");
    try {
      const dani = await Api.prognoza(d.lat, d.lon);
      if (prikaz === brojPrikaza) okvir.replaceChildren(nacrtajDane(d, dani));
    } catch (greska) {
      console.error(greska);
      if (prikaz === brojPrikaza) {
        poruka(okvir, "Greška mreže: prognoza nije učitana. Proveri internet vezu.", "greska", prikaziPrognozu);
      }
    }
  }

  function nacrtajDane(d, dani) {
    const lista = napravi("ul", "dani");
    const prviDan = [...dani.keys()][0] || danas();
    let grupa = null; // uzastopni dani bez prognoze idu u jednu karticu

    const zatvoriGrupu = () => {
      if (!grupa) return;
      const li = napravi("li", "dan bez");
      li.append(napravi("h3", "", raspon(grupa.od, grupa.do)), napravi("p", "", grupa.tekst));
      lista.append(li);
      grupa = null;
    };

    for (let datum = d.dolazak; datum <= d.odlazak; datum = dodajDane(datum, 1)) {
      const p = dani.get(datum);
      if (p && p.kod !== null && p.maks !== null && p.min !== null) {
        zatvoriGrupu();
        lista.append(karticaDana(datum, p));
        continue;
      }
      const tekst = datum < prviDan ? "Ovaj deo boravka je prošao." : "Prognoza još nije dostupna";
      if (grupa && grupa.tekst !== tekst) zatvoriGrupu();
      if (grupa) grupa.do = datum;
      else grupa = { od: datum, do: datum, tekst };
    }
    zatvoriGrupu();
    return lista;
  }

  function karticaDana(datum, p) {
    const { opis, ikonica } = Wmo.opisi(p.kod);
    const li = napravi("li", "dan");
    const slika = napravi("div", "ikonica", ikonica);
    slika.setAttribute("aria-hidden", "true");

    const temperatura = napravi("p", "temperatura");
    const stepeni = (t) => `${Math.round(t) || 0} °C`; // "|| 0" uklanja "-0"
    temperatura.append(napravi("span", "", `${stepeni(p.min)} / `), stepeni(p.maks));
    temperatura.setAttribute("aria-label", `Najniža ${stepeni(p.min)}, najviša ${stepeni(p.maks)}`);
    temperatura.title = "Najniža / najviša temperatura";

    const vrednost = (v, jedinica) => (v === null || v === undefined ? "nema podatka" : `${Math.round(v)}${jedinica}`);
    li.append(
      napravi("h3", "", datumSaDanom(datum)),
      slika,
      napravi("p", "opis", opis),
      temperatura,
      napravi("p", "detalj", `Padavine: ${vrednost(p.padavine, "%")}`),
      napravi("p", "detalj", `Vetar: do ${vrednost(p.vetar, " km/h")}`.replace("do nema", "nema"))
    );
    return li;
  }

  // ---------- Pokretanje ----------

  el("forma-pretraga").addEventListener("submit", (dogadjaj) => {
    dogadjaj.preventDefault();
    if (!el("dugme-pretraga").disabled) pretrazi();
  });
  el("forma-boravak").addEventListener("submit", sacuvajFormu);
  el("dolazak").addEventListener("change", podesiGranice);
  el("dugme-otkazi").addEventListener("click", ocistiFormu);

  Mapa.pokreni((tekst) => {
    el("mapa-poruka").textContent = tekst;
    el("mapa-poruka").hidden = !tekst;
  });
  podesiGranice();
  osvezi();
  Mapa.obuhvatiSve(destinacije);
})();
