// عنصرهای صفحه که در چند جای برنامه استفاده می‌شوند
// چون دیفر هم گذاشتیم این عنصر ها موقع اجرای اسکریپت ساخته شده و null برنمیگردونن
const searchForm = document.getElementById("search-form");
const cityInput = document.getElementById("city-input");
const searchBtn = document.getElementById("search-btn");
const messageBox = document.getElementById("message");
const resultsList = document.getElementById("results-list"); //عنصر لیست نتایج جستجو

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
// جستجوی شهر (موقت)
async function searchCity(name) {
  await new Promise(resolve => setTimeout(resolve, 2000));
  showMessage("جستجو برای: " + name);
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

// گرفتن وضعیت هوای یک مکان (هنوز کامل نکردم)
async function loadWeather(place) {
  showMessage("شهر انتخاب‌شده: " + formatPlaceName(place));
  console.log(place.latitude, place.longitude);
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
      searchBtn.disabled = true;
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