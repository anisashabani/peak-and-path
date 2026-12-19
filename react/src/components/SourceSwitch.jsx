// Kalimi mes shtigjeve tona dhe rrugëve nga OpenStreetMap.
// Komponenti nuk ka state: burimin e mban prindi (TrailsPage) dhe e merr me onChange.
import { ToggleButton, ToggleButtonGroup } from "react-bootstrap";
import "./SourceSwitch.css";

const SOURCES = [
  { value: "picks", label: "Peak and Path picks" },
  { value: "osm", label: "OpenStreetMap routes" }
];

export default function SourceSwitch({ source, counts, onChange }) {
  return (
    <ToggleButtonGroup
      type="radio"
      name="source"
      value={source}
      onChange={onChange}
      className="source-switch"
      aria-label="Trail source"
    >
      {SOURCES.map((item) => (
        <ToggleButton
          key={item.value}
          id={`source-${item.value}`}
          value={item.value}
          variant="outline-primary"
          className="source-switch__btn"
        >
          {item.label}
          {/* Para se të ngarkohen rrugët OSM, numri nuk dihet */}
          <span className="source-switch__count">{counts[item.value] ?? "live"}</span>
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
