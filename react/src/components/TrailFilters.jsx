// Filter bar with controlled inputs (same fields as the classic Explore page).
// Props:
//   filters   - the current filter values (they live in TrailsPage's state)
//   regions   - [{ name, count }] for the region select
//   regionDisabled - true for OpenStreetMap routes, which have no region
//   onChange  - function(newFilters) that TrailsPage uses to update its state
//   onReset   - function() that clears every filter
// This component doesn't keep the filters itself: it shows them and reports changes ("lifting state up").
// OWNER: A4
import { Form, Button } from "react-bootstrap";
import { DIFFICULTY } from "./DifficultyBadge.jsx";
import "./TrailFilters.css";

export default function TrailFilters({ filters, regions, regionDisabled, onChange, onReset }) {
  const update = (field, value) => onChange({ ...filters, [field]: value });

  const toggleDifficulty = (key) => {
    const list = filters.difficulty.includes(key)
      ? filters.difficulty.filter((d) => d !== key)
      : [...filters.difficulty, key];
    update("difficulty", list);
  };

  return (
    <Form onSubmit={(e) => e.preventDefault()} role="search" aria-label="Filter trails" className="pp-filter-bar">
      <Form.Group controlId="r-query" className="pp-filter-bar__query">
        <Form.Label>Search</Form.Label>
        <Form.Control
          type="search"
          placeholder="Trail, peak or village"
          autoComplete="off"
          value={filters.query}
          onChange={(e) => update("query", e.target.value)}
        />
      </Form.Group>

      <Form.Group controlId="r-region">
        <Form.Label>Region</Form.Label>
        <Form.Select value={filters.region} disabled={regionDisabled} onChange={(e) => update("region", e.target.value)}>
          <option value="">All regions</option>
          {regions.map((r) => (
            <option key={r.name} value={r.name}>
              {r.name} ({r.count})
            </option>
          ))}
        </Form.Select>
      </Form.Group>

      <fieldset className="pp-filter-bar__difficulty">
        <legend>Difficulty</legend>
        <div className="pp-chips">
          {Object.entries(DIFFICULTY).map(([key, d]) => (
            <Form.Check
              key={key}
              id={`r-diff-${key}`}
              type="checkbox"
              className="pp-chip"
              label={d.label}
              checked={filters.difficulty.includes(key)}
              onChange={() => toggleDifficulty(key)}
            />
          ))}
        </div>
      </fieldset>

      <Form.Group controlId="r-maxkm">
        <Form.Label>
          Max length: <output>{filters.maxKm >= 25 ? "any" : `${filters.maxKm} km`}</output>
        </Form.Label>
        <Form.Range min={2} max={25} value={filters.maxKm} onChange={(e) => update("maxKm", Number(e.target.value))} />
      </Form.Group>

      <Form.Group controlId="r-sort">
        <Form.Label>Sort by</Form.Label>
        <Form.Select value={filters.sort} onChange={(e) => update("sort", e.target.value)}>
          <option value="name">Name (A–Z)</option>
          <option value="distance">Shortest first</option>
          <option value="duration">Quickest first</option>
          <option value="altitude">Highest first</option>
          <option value="difficulty">Easiest first</option>
        </Form.Select>
      </Form.Group>

      <Button variant="outline-primary" className="pp-filter-bar__reset" onClick={onReset}>
        Clear
      </Button>
    </Form>
  );
}