// WMO kodovi vremena (koje vraća Open-Meteo) → opis na srpskom i ikonica.
const Wmo = (() => {
  const KODOVI = {
    0: ["Vedro", "☀️"],
    1: ["Pretežno vedro", "🌤️"],
    2: ["Delimično oblačno", "⛅"],
    3: ["Oblačno", "☁️"],
    45: ["Magla", "🌫️"],
    48: ["Magla sa injem", "🌫️"],
    51: ["Slaba rosulja", "🌦️"],
    53: ["Umerena rosulja", "🌦️"],
    55: ["Jaka rosulja", "🌧️"],
    56: ["Slaba ledena rosulja", "🌧️"],
    57: ["Jaka ledena rosulja", "🌧️"],
    61: ["Slaba kiša", "🌦️"],
    63: ["Umerena kiša", "🌧️"],
    65: ["Jaka kiša", "🌧️"],
    66: ["Slaba ledena kiša", "🌧️"],
    67: ["Jaka ledena kiša", "🌧️"],
    71: ["Slab sneg", "🌨️"],
    73: ["Umeren sneg", "🌨️"],
    75: ["Jak sneg", "❄️"],
    77: ["Zrnasti sneg", "🌨️"],
    80: ["Slabi pljuskovi", "🌦️"],
    81: ["Umereni pljuskovi", "🌧️"],
    82: ["Jaki pljuskovi", "🌧️"],
    85: ["Slabi snežni pljuskovi", "🌨️"],
    86: ["Jaki snežni pljuskovi", "❄️"],
    95: ["Grmljavina", "⛈️"],
    96: ["Grmljavina sa slabim gradom", "⛈️"],
    99: ["Grmljavina sa jakim gradom", "⛈️"]
  };

  function opisi(kod) {
    const [opis, ikonica] = KODOVI[kod] || ["Nepoznato vreme", "❔"];
    return { opis, ikonica };
  }

  return { opisi };
})();
