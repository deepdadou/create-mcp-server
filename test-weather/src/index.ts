#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const server = new McpServer({
  name: "test-weather",
  version: "1.0.0",
});

server.tool("current_weather", "Get current weather", { location: z.string() },
  async ({ location }) => {
    try {
      const res = await fetch(`https://wttr.in/${encodeURIComponent(location)}?format=j1`);
      if (!res.ok) return { content: [{ type: "text", text: `Error: ${res.status}` }], isError: true };
      const data = await res.json();
      const c = data.current_condition?.[0];
      return { content: [{ type: "text", text: JSON.stringify({
        location: data.nearest_area?.[0]?.areaName?.[0]?.value || location,
        temp: c?.temp_C + "°C",
        feels_like: c?.FeelsLikeC + "°C",
        desc: c?.weatherDesc?.[0]?.value,
        humidity: c?.humidity + "%",
      }, null, 2) }] };
    } catch (e) { return { content: [{ type: "text", text: `Error: ${e}` }], isError: true }; }
  });

server.tool("forecast", "Get 3-day forecast", { location: z.string() },
  async ({ location }) => {
    try {
      const res = await fetch(`https://wttr.in/${encodeURIComponent(location)}?format=j1`);
      if (!res.ok) return { content: [{ type: "text", text: `Error: ${res.status}` }], isError: true };
      const data = await res.json();
      const forecast = data.weather?.slice(0, 3).map((d: any) => ({
        date: d.date, max: d.maxtempC + "°C", min: d.mintempC + "°C",
      }));
      return { content: [{ type: "text", text: JSON.stringify(forecast, null, 2) }] };
    } catch (e) { return { content: [{ type: "text", text: `Error: ${e}` }], isError: true }; }
  });

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
main().catch(console.error);
