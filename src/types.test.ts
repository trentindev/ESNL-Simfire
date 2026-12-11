import { TerrainType, terrainDisplayLabels, terrainLabels } from "./types";

describe("terrain labels", () => {
  // terrainLabels values are logged and compared against by the Hazbot matcher,
  // so they must not follow the rendered text. terrainDisplayLabels is what the
  // UI reads, and it is in French for the Geloux demo.
  it("keeps English data labels for logging", () => {
    expect(terrainLabels[TerrainType.Plains]).toBe("Plains");
    expect(terrainLabels[TerrainType.Foothills]).toBe("Foothills");
    expect(terrainLabels[TerrainType.Mountains]).toBe("Mountains");
  });

  it("renders French display labels", () => {
    expect(terrainDisplayLabels[TerrainType.Plains]).toBe("Plaine");
    expect(terrainDisplayLabels[TerrainType.Foothills]).toBe("Collines");
    expect(terrainDisplayLabels[TerrainType.Mountains]).toBe("Montagnes");
  });
});
