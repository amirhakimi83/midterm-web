// عنصرهای صفحه که در چند جای برنامه استفاده می‌شوند
// چون دیفر هم گذاشتیم این عنصر ها موقع اجرای اسکریپت ساخته شده و null برنمیگردونن
const searchForm = document.getElementById("search-form");
const cityInput = document.getElementById("city-input");
const searchBtn = document.getElementById("search-btn");
const messageBox = document.getElementById("message");
const resultsList = document.getElementById("results-list"); //عنصر لیست نتایج جستجو
const CACHE_MAX_AGE = 30 * 60 * 1000; // حداکثر زمان ماندن دیتا در کش 30 دقیقه است (به میلی‌ثانیه)
// گرفتن عنصر های کارت ها
const currentCard = document.getElementById("current-card");
const cityNameEl = document.getElementById("city-name");
const weatherIconEl = document.getElementById("weather-icon");
const weatherDescEl = document.getElementById("weather-desc");
const tempEl = document.getElementById("temp");
const feelsLikeEl = document.getElementById("feels-like");
const humidityEl = document.getElementById("humidity");
const windEl = document.getElementById("wind");
const cacheInfoEl = document.getElementById("cache-info");

const forecastEl = document.getElementById("forecast");

// جدول کد های وضعیت که توی pdf اومده 
const WEATHER_GROUPS = [
  { codes: [0],    text: "صاف",       icon: "☀️" },
  { codes: [1, 2], text: "کمی ابری",  icon: "🌤️" },
  { codes: [3],    text: "ابری",      icon: "☁️" },
  { codes: [45, 48], text: "مه‌آلود", icon: "🌫️" },
  { codes: [51, 53, 55, 56, 57], text: "نم نم باران", icon: "🌦️" },
  { codes: [61, 63, 65, 66, 67], text: "باران", icon: "🌧️" },
  { codes: [71, 73, 75, 77], text: "برف", icon: "❄️" },
  { codes: [80, 81, 82  ], text: "رگبار باران", icon: "⛈️" },
  { codes: [85, 86], text: "رگبار برف", icon: "🌨️" },
  { codes: [95, 96, 99], text: "رعد و برق", icon: "⚡" }
];

// این تابع کد وضعیت هوا را میگیرد و اگر در جذولی که تعریف کردیم بود متن و ایکون اون هوا را برمیگردونه و اگر نباشه نامشخص برمیگردونه
function getWeatherInfo(code) {
  const group = WEATHER_GROUPS.find(g => g.codes.includes(code));
  if (!group) {
    return { text: "نامشخص", icon: "❓" };
  }
  return { text: group.text, icon: group.icon };
}

// پیام را نشان میدهد
function showMessage(text) {
  messageBox.textContent = text;
}

// بخش پیام‌ها را خالی می‌کند
function clearMessage() {
  messageBox.textContent = "";
}
// نام شهر را به رابط اول می‌فرستیم و بر اساس تعداد نتایج تصمیم می‌گیره
async function searchCity(name) {
  hideResultsList();

  const url = "https://geocoding-api.open-meteo.com/v1/search?name="
    + encodeURIComponent(name) + "&count=5&language=fa";

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Geocoding request failed: " + response.status);
  }
  const data = await response.json();

  // وقتی شهری پیدا نشود، فیلد results در پاسخ وجود نداره
  if (!data.results || data.results.length === 0) {
    showMessage("شهری با این نام پیدا نشد");
    return;
  }

  if (data.results.length === 1) {
    await loadWeather(data.results[0]);     // اگر فقط یک نتیجه داشت مستقیم وضعیت هوا را می‌گیریم
  } else {
    showResultsList(data.results);          // چند نتیجه بود کاربر انتخاب کند
  }
}

//با کلیک دکمه enter جست جو انجام می‌شود و
searchForm.addEventListener("submit", async (event) => {
  event.preventDefault();               // جلوگیری از بارگذاری دوباره‌ی صفحه

  const name = cityInput.value.trim();  // حذف فاصله‌های اول و آخر
  if (name === "") {
    showMessage("لطفاً نام یک شهر را وارد کنید.");
    return;                             
  }

  clearMessage();
  searchBtn.disabled = true;            // جلوگیری از ارسال دوباره
  try {
    await searchCity(name);
  } catch (error) {
    showMessage("ارتباط با سرویس برقرار نشد. دوباره تلاش کنید.");
  } finally {
    searchBtn.disabled = false;        
  }
});

// هوای یک مکان را از حافظه‌ی موقت یا رابط دوم می‌گیرد و نمایش می‌دهد
// هوای یک مکان را از حافظه‌ی موقت یا رابط دوم می‌گیرد و نمایش می‌دهد
async function loadWeather(place) {
  const key = getCacheKey(place);
  const cached = readCache(key);

  // اگر داده‌ی ذخیره‌شده کمتر از ۳۰ دقیقه عمر دارد، بدون تقاضای جدید نمایش بده
  if (cached && Date.now() - cached.savedAt < CACHE_MAX_AGE) {
    const note = "این داده از حافظه‌ی موقت آمده و " + formatAge(cached.savedAt) + " گرفته شده است.";
    renderWeather(place, cached.data, note);
    return;
  }

  try {
    const response = await fetch(buildForecastUrl(place.latitude, place.longitude));
    if (!response.ok) {
      throw new Error("Forecast request failed: " + response.status);
    }
    const data = await response.json();
    saveCache(key, data);
    renderWeather(place, data, "");
  } catch (error) {
    // اگر داده‌ی قدیمی‌تری از همین شهر داریم، با برچسب «داده‌ی قدیمی» نمایش بده
    if (cached) {
      renderWeather(place, cached.data, "داده‌ی قدیمی — " + formatAge(cached.savedAt) + " گرفته شده است.");
      showMessage("ارتباط با سرویس برقرار نشد؛ آخرین داده‌ی ذخیره‌شده نمایش داده می‌شود.");
      return;
    }
    throw error;   // داده‌ای نداریم؛ خطا به فراخواننده می‌رسد تا پیام خطا نمایش دهد
  }
}

// نام شهر و استان و کشور رو با ویرگول کنار هم قرار می‌دهیم
function formatPlaceName(place) {
  return [place.name, place.admin1, place.country]
    .filter(Boolean)       // حذف بخش‌هایی که در پاسخ وجود ندارند
    .join("، ");
}


// لیست نتایج را خالی و پنهان می‌کنیم
function hideResultsList() {
  resultsList.innerHTML = "";
  resultsList.hidden = true;
}

// برای هر نتیجه یک دکمه می‌سازیم تا کاربر شهر موردنظرش رو انتخاب کند
function showResultsList(places) {
  hideResultsList();                         // حذف نتایج جستجوی قبلی

  places.forEach(place => {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = formatPlaceName(place);

    // با انتخاب یک نتیجه، لیست بسته و هوای آن مکان گرفته می‌شود
    button.addEventListener("click", async () => {
      hideResultsList();
      searchBtn.disabled = true; // غیر فعال کردن دکمه جستجو تا زمانی که وضعیت هوا بارگذاری بشه
      try {
        await loadWeather(place);
      } catch (error) {
        showMessage("ارتباط با سرویس برقرار نشد. دوباره تلاش کنید.");
      } finally {
        searchBtn.disabled = false;
      }
    });

    item.appendChild(button);
    resultsList.appendChild(item);
  });

  resultsList.hidden = false;
}

// آدرس رابط پیش‌بینی هوا را برای یک مختصات در یک خط می‌سازیم
function buildForecastUrl(lat, lon) {
  const current = [
    "temperature_2m", "apparent_temperature", "relative_humidity_2m",
    "wind_speed_10m", "weather_code", "is_day"
  ].join(",");

  const daily = [
    "weather_code", "temperature_2m_max", "temperature_2m_min",
    "precipitation_probability_max"
  ].join(",");

  return "https://api.open-meteo.com/v1/forecast"
    + "?latitude=" + lat
    + "&longitude=" + lon
    + "&current=" + current
    + "&daily=" + daily
    + "&timezone=auto&forecast_days=7";
}


// توابع کش
// کلید ذخیره را از مختصات مکان می‌سازیم
function getCacheKey(place) {
  return "weather_" + place.latitude + "_" + place.longitude;
}

// داده‌ی ذخیره‌شده‌ی یک کلید را می‌خوانیم؛ اگر نبود یا خراب بود null برمی‌گرده
function readCache(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch (error) {
    return null;
  }
}

// پاسخ رابط دوم را همراه با زمان دریافت ذخیره می‌کنیم
function saveCache(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify({ savedAt: Date.now(), data: data }));
  } catch (error) {
    console.warn("Saving to localStorage failed", error);
  }
}
// تبدیل به فارسی
function formatAge(savedAt) {
  const minutes = Math.floor((Date.now() - savedAt) / 60000);
  if (minutes < 1) {
    return "کمتر از یک دقیقه پیش";
  }
  return minutes.toLocaleString("fa-IR") + " دقیقه پیش";
}

// کل وضعیت هوا را نمایش می‌دهیم
function renderWeather(place, data, cacheNote) {
  clearMessage();
  renderCurrent(place, data);
  cacheInfoEl.textContent = cacheNote;
  currentCard.hidden = false;
  renderForecast(data);
}

// یک عدد را با ارقام فارسی و یکای آن برمی‌گردانیم
function formatValue(value, unit) {
  return value.toLocaleString("fa-IR") + " " + unit;
}

// کارت هوای فعلی را با داده‌های بخش current پر می‌کنیم
function renderCurrent(place, data) {
  const current = data.current;
  const units = data.current_units;
  const info = getWeatherInfo(current.weather_code);

  // نام شهر و کشور
  cityNameEl.textContent = [place.name, place.country].filter(Boolean).join("، ");

  weatherIconEl.textContent = info.icon;
  weatherDescEl.textContent = info.text;

  tempEl.textContent = formatValue(current.temperature_2m, units.temperature_2m);
  feelsLikeEl.textContent = formatValue(current.apparent_temperature, units.apparent_temperature);
  humidityEl.textContent = formatValue(current.relative_humidity_2m, units.relative_humidity_2m);
  windEl.textContent = formatValue(current.wind_speed_10m, units.wind_speed_10m);


  currentCard.classList.toggle("night", current.is_day === 0);
}


// یک عدد را با ارقام فارسی و یکای آن برمی‌گرداند؛ اگر مقدار نبود خط تیره نشان می‌دهد
// برای محک کاری هست
function formatValue(value, unit) {
  if (value === null || value === undefined) {
    return "—";
  }
  return value.toLocaleString("fa-IR") + " " + unit;
}

// برای کارت اول امروز و برای بقیه نام روز هفته به فارسی را برمی‌گرداند
function getWeekdayName(dateString, index) {
  if (index === 0) {
    return "امروز";
  }
  return new Date(dateString).toLocaleDateString("fa-IR", {
    weekday: "long",
    timeZone: "UTC"
  });
}

// یک عنصر با کلاس و متن مشخص می‌سازد و به عنصر والد اضافه می‌کنیم
function appendElement(parent, tag, className, text) {
  const el = document.createElement(tag);
  el.className = className;
  el.textContent = text;
  parent.appendChild(el);
  return el;
}

// برای هر روز از بخش daily یک کارت کوچک پیش‌بینی می‌سازیم
function renderForecast(data) {
  const daily = data.daily;
  const units = data.daily_units;

  forecastEl.innerHTML = "";   // حذف کارت‌های شهر قبلی

  daily.time.forEach((date, i) => {
    const info = getWeatherInfo(daily.weather_code[i]);

    const card = document.createElement("div");
    card.className = "forecast-card";

    appendElement(card, "h3", "forecast-day", getWeekdayName(date, i));
    appendElement(card, "div", "forecast-icon", info.icon);
    appendElement(card, "p", "forecast-temp",
      "بیشینه: " + formatValue(daily.temperature_2m_max[i], units.temperature_2m_max));
    appendElement(card, "p", "forecast-temp",
      "کمینه: " + formatValue(daily.temperature_2m_min[i], units.temperature_2m_min));
    appendElement(card, "p", "forecast-rain",
      "احتمال بارش: " + formatValue(daily.precipitation_probability_max[i], units.precipitation_probability_max));

    forecastEl.appendChild(card);
  });

  forecastEl.hidden = false;
}


// هوای یک مکان را با غیرفعال کردن دکمه و مدیریت خطا نمایش می‌دهد
async function showWeatherFor(place) {
  hideResultsList();
  searchBtn.disabled = true;
  try {
    await loadWeather(place);
  } catch (error) {
    showMessage("ارتباط با سرویس برقرار نشد. دوباره تلاش کنید.");
  } finally {
    searchBtn.disabled = false;
  }
}