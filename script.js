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
