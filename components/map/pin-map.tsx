"use client";

import { MapPin } from "lucide-react";
import { type Map, Marker } from "maplibre-gl";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { Button } from "@/components/ui/button";
import type { Tiles } from "@/lib/map/tiles";
import { draw, draws } from "./draw";

export interface Point {
  lat: number;
  lng: number;
}

interface PinMapProps {
  label: string;
  pin?: Point;
  // What the map shows until there is a pin.
  around?: Point;
  onPin: (pin: Point) => void;
  tiles: Tiles;
}

// All of Ethiopia.
const COUNTRY = { center: { lat: 9, lng: 39.5 }, zoom: 5 };
const TOWN = 11;
const STREET = 14;

// To a tenth of a metre.
const near = (n: number) => Number(n.toFixed(6));
const at = ({ lat, lng }: Point): Point => ({ lat: near(lat), lng: near(lng) });

// A map to put a pin on: with a click, by dragging it, or in the middle of the map
// with a button, for the keyboard.
export default function PinMap(props: PinMapProps) {
  const [can] = useState(draws);
  if (!can) return <p className="map map-words">This browser can’t draw the map.</p>;
  return <Drawn {...props} />;
}

function Drawn({ label, pin, around, onPin, tiles: { url, credit } }: PinMapProps) {
  const place = useRef<HTMLDivElement>(null);
  const [element] = useState(() => {
    const element = document.createElement("div");
    element.className = "map-pin";
    return element;
  });
  const [marker] = useState(
    () => new Marker({ element, draggable: true, anchor: "bottom" }),
  );
  const [map, setMap] = useState<Map>();
  const put = useEffectEvent((point: Point) => onPin(at(point)));
  const start = useEffectEvent(() =>
    pin
      ? { center: pin, zoom: STREET }
      : around
        ? { center: around, zoom: TOWN }
        : COUNTRY,
  );

  useEffect(() => {
    const drawn = draw(place.current!, { label, ...start(), tiles: { url, credit } });
    drawn.on("click", ({ lngLat }) => put(lngLat));
    const dropped = () => put(marker.getLngLat());
    marker.on("dragend", dropped);
    setMap(drawn);
    return () => {
      marker.off("dragend", dropped);
      drawn.remove();
    };
  }, [label, url, credit, marker]);

  const { lat, lng } = pin ?? {};
  useEffect(() => {
    if (!map) return;
    if (lat === undefined || lng === undefined) marker.remove();
    else marker.setLngLat({ lat, lng }).addTo(map);
  }, [map, marker, lat, lng]);

  // Another town was chosen.
  const { lat: townLat, lng: townLng } = around ?? {};
  useEffect(() => {
    if (map && lat === undefined && townLat !== undefined && townLng !== undefined)
      map.jumpTo({ center: { lat: townLat, lng: townLng }, zoom: TOWN });
  }, [map, lat, townLat, townLng]);

  return (
    <>
      <div ref={place} className="map" />
      <Button className="self-start" onClick={() => map && onPin(at(map.getCenter()))}>
        Put the pin in the middle
      </Button>
      {createPortal(<MapPin aria-hidden />, element)}
    </>
  );
}
