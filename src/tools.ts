import { DynamicTool } from "@langchain/core/tools";

export const calculatorTool = new DynamicTool({
  name: "calculator",
  description:
    "Performs basic arithmetic. Input must be a valid math expression, e.g. '2 + 2' or '10 * 5 / 2'.",
  func: async (input: string) => {
    try {
      const result = Function(`"use strict"; return (${input})`)();
      return String(result);
    } catch {
      return "Error: invalid expression";
    }
  },
});

export const currentTimeTool = new DynamicTool({
  name: "current_time",
  description: "Returns the current date and time in ISO format. No input required.",
  func: async () => new Date().toISOString(),
});

// Uses Open-Meteo (free, no API key) + geocoding via nominatim
export const weatherTool = new DynamicTool({
  name: "get_weather",
  description:
    "Gets current weather for a city. Input should be a city name, e.g. 'London' or 'New York'.",
  func: async (city: string) => {
    try {
      // Step 1: geocode city -> lat/lon via Open-Meteo geocoding API
      const geoRes = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
      );
      const geoData = (await geoRes.json()) as {
        results?: { name: string; country: string; latitude: number; longitude: number }[];
      };

      if (!geoData.results || geoData.results.length === 0) {
        return `Could not find location: ${city}`;
      }

      const { name, country, latitude, longitude } = geoData.results[0]!;

      // Step 2: fetch current weather
      const weatherRes = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
          `&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code` +
          `&temperature_unit=celsius&wind_speed_unit=kmh`
      );
      const weatherData = (await weatherRes.json()) as {
        current: {
          temperature_2m: number;
          relative_humidity_2m: number;
          wind_speed_10m: number;
          weather_code: number;
        };
      };

      const { temperature_2m, relative_humidity_2m, wind_speed_10m, weather_code } =
        weatherData.current;

      const condition = WMO_CODES[weather_code] ?? "Unknown";

      return (
        `Weather in ${name}, ${country}: ${condition}. ` +
        `Temperature: ${temperature_2m}°C, Humidity: ${relative_humidity_2m}%, Wind: ${wind_speed_10m} km/h`
      );
    } catch (err) {
      return `Error fetching weather: ${String(err)}`;
    }
  },
});

// Subset of WMO weather interpretation codes
const WMO_CODES: Record<number, string> = {
  0: "Clear sky",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Foggy",
  48: "Icy fog",
  51: "Light drizzle",
  61: "Slight rain",
  63: "Moderate rain",
  65: "Heavy rain",
  71: "Slight snow",
  73: "Moderate snow",
  75: "Heavy snow",
  80: "Slight rain showers",
  81: "Moderate rain showers",
  95: "Thunderstorm",
  99: "Thunderstorm with hail",
};
