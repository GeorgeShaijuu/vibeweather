const API_URL = "https://api.open-meteo.com/v1/forecast";

export const fetchWeatherData = async (latitude, longitude) => {
  const url = new URL(API_URL);
  url.searchParams.append("latitude", latitude);
  url.searchParams.append("longitude", longitude);
  url.searchParams.append("current", "temperature_2m,wind_speed_10m");
  url.searchParams.append(
    "hourly",
    "temperature_2m,relative_humidity_2m,wind_speed_10m"
  );
  url.searchParams.append("timezone", "Asia/Kolkata");

  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    return data;
  } catch (error) {
    console.error("Error fetching weather data:", error);
    throw error;
  }
};
