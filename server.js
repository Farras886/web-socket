import { WebSocketServer } from "ws";
import axios from "axios";

const wss = new WebSocketServer({ port: 8080 });
console.log("WebSocket berjalan di ws://localhost:8080");

// API Cuaca
const API_KEY = "f437ef3ab68d2f3b2cf1d916f89d2448";
const DEFAULT_CITY = "Pontianak";

// Ambil data cuaca
async function getWeather(city = DEFAULT_CITY) {
  try {
    const response = await axios.get(
      `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${API_KEY}&units=metric`
    );

    const data = response.data;

    return {
      location: data.name,
      temperature: Math.round(data.main.temp),
      humidity: data.main.humidity,
      windSpeed: data.wind.speed,
      desc: data.weather[0].description,
      main: data.weather[0].main,
      iconCode: data.weather[0].icon
    };

  } catch (err) {
    if (err.response && err.response.status === 404) {
      return { error: "Kota tidak terdaftar" };
    }

    return { error: "Gagal mengambil data cuaca" };
  }
}


wss.on("connection", (ws) => {
  console.log("Client terhubung");

  let currentCity = DEFAULT_CITY;

  ws.on("message", async (msg) => {
    try {
      const data = JSON.parse(msg);

      // Jika client mengubah kota
      if (data.type === "setCity") {
        currentCity = data.city;
        console.log("Kota diubah ke:", currentCity);

        const weatherData = await getWeather(currentCity);
        ws.send(JSON.stringify({ type: "weather", weather: weatherData }));
      }
    } catch (e) {
      console.log("Message error:", e.message);
    }
  });

  // Kirim waktu
  const clock = setInterval(() => {
    ws.send(JSON.stringify({ type: "time", time: new Date().toLocaleTimeString() }));
  }, 1000);

  // Kirim cuaca berkala
  const weatherInterval = setInterval(async () => {
    const weatherData = await getWeather(currentCity);
    ws.send(JSON.stringify({ type: "weather", weather: weatherData }));
  }, 30000);

  ws.on("close", () => {
    clearInterval(clock);
    clearInterval(weatherInterval);
  });
});

