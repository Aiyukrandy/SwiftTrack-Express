export async function getCoordinates(location: string) {
  const apiKey = process.env.GEOAPIFY_API_KEY;

console.log("GEOAPIFY KEY CHECK:", apiKey ? "Key is present" : "Key is missing");

  if (!apiKey) {
    throw new Error("Geoapify API key is missing.");
  }

  const url =
    `https://api.geoapify.com/v1/geocode/search?text=${encodeURIComponent(location)}&limit=1&apiKey=${apiKey}`;

  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Geoapify error: ${text}`);
  }

  const data = await response.json();

  if (
    !data.features ||
    !Array.isArray(data.features) ||
    data.features.length === 0
  ) {
    throw new Error(`Location not found: ${location}`);
  }

  return {
    lat: data.features[0].properties.lat,
    lng: data.features[0].properties.lon,
  };
}