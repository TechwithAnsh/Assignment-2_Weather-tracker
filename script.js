const GEO_URL     = "https://geocoding-api.open-meteo.com/v1/search";
const WEATHER_URL = "https://api.open-meteo.com/v1/forecast";

const cityInput       = document.getElementById("cityInput");
const searchBtn       = document.getElementById("searchBtn");
const weatherBox      = document.getElementById("weatherBox");
const historyBox      = document.getElementById("historyBox");
const clearHistBtn    = document.getElementById("clearHistBtn");
const consoleBox      = document.getElementById("consoleBox");
const clearConsoleBtn = document.getElementById("clearConsoleBtn");

/* ─── Console Logger ─── */
function cLog(type, message) {
  var div = document.createElement("div");
  div.className = "log " + type;
  div.innerHTML = '<span class="badge">' + type.toUpperCase() + '</span> ' + message;
  consoleBox.appendChild(div);
  consoleBox.scrollTop = consoleBox.scrollHeight;
}

/* ─── Weather Code → Emoji & Condition ─── */
function getEmoji(code) {
  if (code === 0)  return "☀️";
  if (code <= 3)   return "⛅";
  if (code <= 49)  return "🌫️";
  if (code <= 69)  return "🌧️";
  if (code <= 79)  return "❄️";
  if (code <= 99)  return "⛈️";
  return "🌡️";
}

function getCondition(code) {
  if (code === 0)  return "Clear Sky";
  if (code <= 3)   return "Partly Cloudy";
  if (code <= 49)  return "Fog";
  if (code <= 55)  return "Drizzle";
  if (code <= 69)  return "Rain";
  if (code <= 79)  return "Snow";
  if (code <= 99)  return "Thunderstorm";
  return "Unknown";
}

/* ─── Geocode City → Coordinates ─── */
async function geocodeCity(city) {
  cLog("async", 'Geocoding <span class="hl">"' + city + '"</span>...');
  const res = await fetch(GEO_URL + "?name=" + encodeURIComponent(city) + "&count=1&language=en&format=json");
  const data = await res.json();
  if (!data.results || data.results.length === 0) throw new Error("City not found");
  cLog("promise", 'Geocode resolved → <span class="hl">' + data.results[0].name + '</span>, ' + data.results[0].country);
  return data.results[0];
}

/* ─── Fetch Weather ─── */
async function getWeather(lat, lon) {
  cLog("async", 'Fetching weather for <span class="hl">' + lat.toFixed(2) + ', ' + lon.toFixed(2) + '</span>...');
  const url = WEATHER_URL +
    "?latitude=" + lat +
    "&longitude=" + lon +
    "&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,visibility" +
    "&wind_speed_unit=kmh&timezone=auto";
  const res = await fetch(url);
  const data = await res.json();
  cLog("promise", '.then() resolved — HTTP <span class="hl">' + res.status + '</span>');
  return data;
}

/* ─── Render Weather ─── */
function renderWeather(current, place) {
  const temp  = Math.round(current.temperature_2m);
  const feels = Math.round(current.apparent_temperature);
  const hum   = current.relative_humidity_2m;
  const wind  = current.wind_speed_10m;
  const vis   = current.visibility;
  const code  = current.weather_code;
  const emoji = getEmoji(code);
  const condition = getCondition(code);

  weatherBox.innerHTML =
    `<div class="weather-banner">
      <span class="banner-emoji">${emoji}</span>
      <div>
        <div class="banner-temp">${temp}°C</div>
        <div class="banner-condition">${condition}</div>
        <div class="banner-location">${place.name}, ${place.country}</div>
      </div>
    </div>` +
    `<div class="weather-item"><label>📍 City</label><span>${place.name}, ${place.country}</span></div>` +
    `<div class="weather-item"><label>🌡️ Temperature</label><span>${temp} °C</span></div>` +
    `<div class="weather-item"><label>🤒 Feels Like</label><span>${feels} °C</span></div>` +
    `<div class="weather-item"><label>🌤️ Weather</label><span>${condition}</span></div>` +
    `<div class="weather-item"><label>💧 Humidity</label>
      <span class="humidity-wrap">${hum}%
        <span class="humidity-bar"><span class="humidity-fill" style="width:${hum}%"></span></span>
      </span>
    </div>` +
    `<div class="weather-item"><label>💨 Wind Speed</label><span>${wind} km/h</span></div>` +
    `<div class="weather-item"><label>👁️ Visibility</label><span>${(vis / 1000).toFixed(1)} km</span></div>`;

  cLog("sync", "DOM updated — weather rendered.");
}

/* ─── Search History (localStorage) ─── */
function saveHistory(city) {
  let hist = JSON.parse(localStorage.getItem("weatherHistory")) || [];
  hist = hist.filter(c => c.toLowerCase() !== city.toLowerCase());
  hist.unshift(city);
  if (hist.length > 8) hist = hist.slice(0, 8);
  localStorage.setItem("weatherHistory", JSON.stringify(hist));
  cLog("info", 'Saved <span class="hl">"' + city + '"</span> to localStorage.');
  showHistory();
}

function showHistory() {
  const hist = JSON.parse(localStorage.getItem("weatherHistory")) || [];
  historyBox.innerHTML = "";
  if (hist.length === 0) {
    historyBox.innerHTML = '<span class="no-history">No searches yet.</span>';
    return;
  }
  hist.forEach(city => {
    const btn = document.createElement("button");
    btn.textContent = city;
    btn.addEventListener("click", () => {
      cLog("sync", '[EVENT] History chip clicked → <span class="hl">"' + city + '"</span>');
      cityInput.value = city;
      search(city);
    });
    historyBox.appendChild(btn);
  });
}

function clearHistory() {
  localStorage.removeItem("weatherHistory");
  cLog("info", "History cleared.");
  showHistory();
}

/* ─── Main Search (event loop demo) ─── */
async function search(city) {
  cLog("sync", '[CALL STACK] search("' + city + '") — synchronous start.');

  weatherBox.innerHTML = '<div class="loading-text">🔍 Fetching weather...</div>';

  // Microtask vs Macrotask demonstration
  Promise.resolve().then(function() {
    cLog("promise", "[MICROTASK] Promise.resolve().then() — runs before setTimeout.");
  });

  setTimeout(function() {
    cLog("callback", "[MACROTASK] setTimeout(0) — runs after microtasks.");
  }, 0);

  cLog("sync", "[CALL STACK] Sync code continues after scheduling tasks.");

  try {
    const place = await geocodeCity(city);
    const data  = await getWeather(place.latitude, place.longitude);
    cLog("success", 'Weather data received for <span class="hl">' + place.name + '</span>.');
    renderWeather(data.current, place);
    saveHistory(place.name);
  } catch (err) {
    cLog("error", "[CATCH] " + err.message);
    weatherBox.innerHTML = `<div class="error-text">⚠️ ${err.message}</div>`;
  } finally {
    cLog("info", "[FINALLY] Search complete — always runs.");
  }
}

/* ─── Event Listeners ─── */
searchBtn.addEventListener("click", () => {
  const city = cityInput.value.trim();
  if (city) {
    cLog("sync", "[EVENT] 'click' on Search button.");
    search(city);
  }
});

cityInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    const city = cityInput.value.trim();
    if (city) {
      cLog("sync", "[EVENT] Enter key pressed.");
      search(city);
    }
  }
});

document.querySelectorAll(".tip-chip").forEach(chip => {
  chip.addEventListener("click", () => {
    const city = chip.dataset.city;
    cityInput.value = city;
    cLog("sync", '[TIP] Clicked → <span class="hl">"' + city + '"</span>');
    search(city);
  });
});

clearHistBtn.addEventListener("click", () => {
  cLog("sync", "[EVENT] Clear History clicked.");
  clearHistory();
});

clearConsoleBtn.addEventListener("click", () => {
  consoleBox.innerHTML = "";
  cLog("sync", "Console cleared.");
});

/* ─── Init ─── */
cLog("sync", "[INIT] Script loaded — DOM ready.");
cLog("sync", "[INIT] Event listeners registered.");
cLog("info", "[INIT] Open-Meteo API ready — no API key needed.");
cLog("async", "[EVENT LOOP] Call stack empty — awaiting input...");
showHistory();
