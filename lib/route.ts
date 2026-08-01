export async function getRoadRoute(
  originLng: number,
  originLat: number,
  destinationLng: number,
  destinationLat: number
) {
  const response = await fetch("/api/route", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      originLng,
      originLat,
      destinationLng,
      destinationLat,
    }),
  });

  if (!response.ok) {
    throw new Error("Failed to fetch road route");
  }

  const data = await response.json();
  console.log("ORS RESPONSE:", data);

  return data.features[0].geometry.coordinates.map(
    ([lng, lat]: [number, number]) => [lat, lng]
  );
}