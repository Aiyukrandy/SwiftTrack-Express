import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const {
      originLng,
      originLat,
      destinationLng,
      destinationLat,
    } = await req.json();

    const apiKey = process.env.OPENROUTESERVICE_API_KEY;

    console.log("API KEY EXISTS:", !!apiKey);

    const response = await fetch(
  "https://api.heigit.org/openrouteservice/v2/directions/driving-car/geojson",
      {
        method: "POST",
        headers: {
          Authorization: apiKey!,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          coordinates: [
            [originLng, originLat],
            [destinationLng, destinationLat],
          ],
          // Public coordinates are rounded, so allow snapping to the nearest road
          radiuses: [-1, -1],
        }),
      }
    );

  const text = await response.text();

console.log("ORS STATUS:", response.status);
console.log("ORS RESPONSE:", text);

return new NextResponse(text, {
  status: response.status,
  headers: {
    "Content-Type": "application/json",
  },
});

  } catch (err) {
    console.error("SERVER ERROR:", err);

    return NextResponse.json(
      { error: "Server crashed" },
      { status: 500 }
    );
  }
}