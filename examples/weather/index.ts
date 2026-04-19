#!/usr/bin/env node
/**
 * Weather MCP Server Example
 *
 * Provides weather data via wttr.in API.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const server = new McpServer({
  name: "weather",
  version: "1.0.0",
  instructions: "Weather MCP server using wttr.in. No API key required.",
});

server.tool("current_weather", "Get current weather for location", {
  location: z.string().describe("City name or coordinates (e.g., 'Beijing', '40.7,-74.0')"),
}, async ({ location }) => {
  try {
    const res = await fetch(`https://wttr.in/${encodeURIComponent(location)}?format=j1`);
    if (!res.ok) {
      return { content: [{ type: "text", text: `Error: HTTP ${res.status}` }], isError: true };
    }
    const data = await res.json();
    const current = data.current_condition?.[0];
    const result = {
      location: data.nearest_area?.[0]?.areaName?.[0]?.value || location,
      temperature: `${current?.temp_C}°C / ${current?.temp_F}°F`,
      feels_like: `${current?.FeelsLikeC}°C`,
      description: current?.weatherDesc?.[0]?.value,
      humidity: `${current?.humidity}%`,
      wind: `${current?.windspeedKmph} km/h ${current?.winddir16Point}`,
      visibility: `${current?.visibility} km`,
      uv_index: current?.uvIndex,
    };
    return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
  } catch (e) {
    return { content: [{ type: "text", text: `Error: ${e}` }], isError: true };
  }
});

server.tool("forecast", "Get 3-day weather forecast", {
  location: z.string(),
}, async ({ location }) => {
  try {
    const res = await fetch(`https://wttr.in/${encodeURIComponent(location)}?format=j1`);
    if (!res.ok) {
      return { content: [{ type: "text", text: `Error: HTTP ${res.status}` }], isError: true };
    }
    const data = await res.json();
    const forecast = data.weather?.slice(0, 3).map((day: any) => ({
      date: day.date,
      max_temp: `${day.maxtempC}°C`,
      min_temp: `${day.mintempC}°C`,
      avg_temp: `${day.avgtempC}°C`,
      description: day.hourly?.[4]?.weatherDesc?.[0]?.value,
      sun_rise: day.astronomy?.[0]?.sunrise,
      sun_set: day.astronomy?.[0]?.sunset,
    }));
    return { content: [{ type: "text", text: JSON.stringify(forecast, null, 2) }] };
  } catch (e) {
    return { content: [{ type: "text", text: `Error: ${e}` }], isError: true };
  }
});

server.tool("air_quality", "Get air quality index", {
  location: z.string(),
}, async ({ location }) => {
  try {
    const res = await fetch(`https://wttr.in/${encodeURIComponent(location)}?format=j1`);
    if (!res.ok) {
      return { content: [{ type: "text", text: `Error: HTTP ${res.status}` }], isError: true };
    }
    const data = await res.json();
    const aq = data.current_condition?.[0]?.air_quality;
    if (!aq) {
      return { content: [{ type: "text", text: "Air quality data not available for this location" }] };
    }
    const result = {
      "US_EPA_Index": aq["us-epa-index"],
      "UK_DEFRA_Index": aq["uk-defra-index"],
      "PM2.5": aq["pm2.5"],
      "PM10": aq["pm10"],
      "O3": aq["o3"],
      "NO2": aq["no2"],
      "SO2": aq["so2"],
    };
    return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
  } catch (e) {
    return { content: [{ type: "text", text: `Error: ${e}` }], isError: true };
  }
});

// Prompt for weather report
server.prompt("weather_report", {
  description: "Generate a weather report prompt",
  argsSchema: z.object({
    location: z.string().describe("Location to get weather for"),
  }),
}, async ({ location }) => ({
  messages: [{
    role: "user",
    content: {
      type: "text",
      text: `Please get the current weather and 3-day forecast for ${location}, then provide a natural language summary.`,
    },
  }],
}));

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch(console.error);
