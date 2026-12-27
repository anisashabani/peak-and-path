import { Card } from "react-bootstrap";
import DifficultyBadge from "./DifficultyBadge.jsx";
import { formatDuration } from "../utils/filterTrails.js";
import "./TrailCard.css";

const OSM_IMAGE = "./img/trails/osm-route.jpg";

function formatMeters(value) {
  return `${Math.round(value).toLocaleString("en-US")} m`;
}

function getPlace(trail) {
  if (trail.source !== "osm") return `${trail.region} · ${trail.municipality}`;
  if (trail.from && trail.to) return `${trail.from} → ${trail.to}`;
  return trail.network ? `${trail.network} route` : "Hiking route";
}

function getStats(trail) {
  const length = trail.distanceKm ? `${trail.distanceKm} km` : "–";
  if (trail.source === "osm") {
    return [
      { label: "length", value: length },
      { label: "type", value: trail.roundtrip ? "Loop" : "Route" }
    ];
  }
  return [
    { label: "length", value: length },
    { label: "gain", value: formatMeters(trail.elevationGainM) },
    { label: "high point", value: formatMeters(trail.maxAltitudeM) }
  ];
}

export default function TrailCard({ trail }) {
  const isOsm = trail.source === "osm";
  const url = `../../trail.html?id=${encodeURIComponent(trail.id)}`;
  const image = isOsm ? OSM_IMAGE : trail.images[0];
  const time = isOsm ? trail.network : formatDuration(trail.durationMin);

  return (
    <Card as="article" className="trail-card h-100">
      <span className="trail-card__source">{isOsm ? "OpenStreetMap" : "Peak and Path pick"}</span>
      <Card.Img variant="top" src={image} alt="" loading="lazy" width="400" height="240" className="trail-card__img" />

      <Card.Body className="trail-card__body">
        <div className="trail-card__meta">
          <DifficultyBadge difficulty={trail.difficulty} />
          {time && <span className="trail-card__time">{time}</span>}
        </div>

        <Card.Title as="h3" className="trail-card__title">
          <a href={url} className="stretched-link">{trail.name}</a>
        </Card.Title>
        <Card.Text className="trail-card__place">{getPlace(trail)}</Card.Text>

        <ul className="trail-card__stats" aria-label="Trail stats">
          {getStats(trail).map((stat) => (
            <li key={stat.label}>
              <strong>{stat.value}</strong>
              {stat.label}
            </li>
          ))}
        </ul>
      </Card.Body>
    </Card>
  );
}
