'use client';

import { getRoadRoute } from '@/lib/route';
import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useMap } from 'react-leaflet';

const MapContainer = dynamic(
  () => import('react-leaflet').then((m) => m.MapContainer),
  { ssr: false }
);

const TileLayer = dynamic(
  () => import('react-leaflet').then((m) => m.TileLayer),
  { ssr: false }
);

const Polyline = dynamic(
  () => import('react-leaflet').then((m) => m.Polyline),
  { ssr: false }
);

const Marker = dynamic(
  () => import('react-leaflet').then((m) => m.Marker),
  { ssr: false }
);

const Popup = dynamic(
  () => import('react-leaflet').then((m) => m.Popup),
  { ssr: false }
);

function ResizeMap() {
  const map = useMap();

  useEffect(() => {
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 500);

    const resize = () => map.invalidateSize();

    window.addEventListener('resize', resize);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', resize);
    };
  }, [map]);

  return null;
}

interface TrackingMapProps {
  originLat: number | null;
  originLng: number | null;
  destinationLat: number | null;
  destinationLng: number | null;
  currentLat: number | null;
  currentLng: number | null;
}

export function TrackingMap({
  originLat,
  originLng,
  destinationLat,
  destinationLng,
  currentLat,
  currentLng,
}: TrackingMapProps) {

  const [route, setRoute] = useState<[number, number][]>([]);

  useEffect(() => {
    async function loadIcon() {
      const L = await import('leaflet');

      L.default.Marker.prototype.options.icon =
        L.default.icon({
          iconUrl: '/images/marker-icon.png',
          shadowUrl: '/images/marker-shadow.png',
          iconSize: [25, 41],
          iconAnchor: [12, 41],
        });
    }

    loadIcon();
  }, []);


  if (
    originLat == null ||
    originLng == null ||
    destinationLat == null ||
    destinationLng == null ||
    currentLat == null ||
    currentLng == null
  ) {
    return (
      <div className="flex h-full items-center justify-center rounded-xl border">
        Coordinates unavailable
      </div>
    );
  }


  const safeOriginLat = originLat;
  const safeOriginLng = originLng;
  const safeDestinationLat = destinationLat;
  const safeDestinationLng = destinationLng;
  const safeCurrentLat = currentLat;
  const safeCurrentLng = currentLng;


  useEffect(() => {

    async function loadRoute() {

      try {

        const roadRoute = await getRoadRoute(
          safeOriginLng,
          safeOriginLat,
          safeDestinationLng,
          safeDestinationLat
        );

        setRoute(roadRoute);

      } catch (error) {

        console.error(error);

        setRoute([
          [safeOriginLat, safeOriginLng],
          [safeCurrentLat, safeCurrentLng],
          [safeDestinationLat, safeDestinationLng],
        ]);

      }

    }

    loadRoute();

  }, [
    originLat,
    originLng,
    destinationLat,
    destinationLng,
    currentLat,
    currentLng,
  ]);


  return (
    <div className="h-full w-full">
      <MapContainer
        center={[safeCurrentLat, safeCurrentLng]}
        zoom={5}
        scrollWheelZoom
        className="h-[450px] w-full rounded-xl"
      >

        <ResizeMap />

        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <Polyline
          positions={route}
          color="#2563eb"
          weight={5}
        />


        <Marker position={[safeOriginLat, safeOriginLng]}>
          <Popup>
            Origin
          </Popup>
        </Marker>


        <Marker position={[safeCurrentLat, safeCurrentLng]}>
          <Popup>
            Current Package Location
          </Popup>
        </Marker>


        <Marker position={[safeDestinationLat, safeDestinationLng]}>
          <Popup>
            Destination
          </Popup>
        </Marker>


      </MapContainer>
    </div>
  );
}