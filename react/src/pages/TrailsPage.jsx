// Faqja "Explore" në React. Ajo e mban STATE-in dhe i kalon të dhënat poshtë përmes PROPS.
//   state:  burimi (source), filtrat, rrugët e OpenStreetMap dhe sa prej tyre shfaqen
//   props:  TrailFilters merr filters + onChange, TrailList merr shtigjet që duhen shfaqur
import { useEffect, useMemo, useState } from "react";
import { Container, Alert, Button, Spinner } from "react-bootstrap";
import SourceSwitch from "../components/SourceSwitch.jsx";
import TrailFilters from "../components/TrailFilters.jsx";
import TrailList from "../components/TrailList.jsx";
import { DEFAULT_FILTERS, filterTrails, filterOsmRoutes, getRegions } from "../utils/filterTrails.js";
import { getOsmRoutes } from "../api/osmRoutes.js";

const PAGE_SIZE = 24;

// "1 trail" ose "5 trails" (njëjës/shumës)
const countText = (n, noun) => (n === 0 ? `No ${noun}s found` : `${n} ${noun}${n === 1 ? "" : "s"}`);

export default function TrailsPage({ trails }) {
  const [source, setSource] = useState("picks");
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [osm, setOsm] = useState({ status: "idle", routes: [], error: "" });
  const [shown, setShown] = useState(PAGE_SIZE);

  // Ngarko rrugët e OpenStreetMap vetëm një herë, kur hapet për herë të parë ajo skedë
  useEffect(() => {
    if (source !== "osm" || osm.status !== "idle") return;
    setOsm({ status: "loading", routes: [], error: "" });
    getOsmRoutes()
      .then((routes) => setOsm({ status: "ready", routes, error: "" }))
      .catch((error) => setOsm({ status: "error", routes: [], error: error.message }));
  }, [source, osm.status]);

  // useMemo: rillogarit vetëm kur ndryshojnë inputet, jo në çdo render
  const regions = useMemo(() => getRegions(trails), [trails]);
  const visible = useMemo(
    () => (source === "osm" ? filterOsmRoutes(osm.routes, filters) : filterTrails(trails, filters)),
    [source, osm.routes, trails, filters]
  );

  const changeSource = (next) => {
    setSource(next);
    setShown(PAGE_SIZE);
  };

  const osmCount = { idle: "live", loading: "…", ready: osm.routes.length, error: "offline" }[osm.status];
  const loading = source === "osm" && osm.status === "loading";
  const list = source === "osm" ? visible.slice(0, shown) : visible;

  return (
    <>
      <Container as="header" className="pp-explore-head">
        <div>
          <h1>Explore trails in Kosovo</h1>
          <p>Hand-picked trails with full details, plus every hiking route mapped by the OpenStreetMap community.</p>
        </div>
        <SourceSwitch source={source} counts={{ picks: trails.length, osm: osmCount }} onChange={changeSource} />
      </Container>

      <Container>
        <TrailFilters
          filters={filters}
          regions={regions}
          regionDisabled={source === "osm"}
          onChange={setFilters}
          onReset={() => setFilters(DEFAULT_FILTERS)}
        />
      </Container>

      <Container as="section" id="results" className="pp-results" aria-labelledby="results-title">
        <h2 id="results-title" className="pp-results__count" aria-live="polite">
          {loading ? "Loading routes from OpenStreetMap…" : countText(visible.length, source === "osm" ? "route" : "trail")}
        </h2>

        {loading && (
          <Alert variant="light" className="pp-notice d-flex align-items-center gap-3">
            <Spinner animation="border" size="sm" aria-hidden="true" />
            Asking OpenStreetMap for every hiking route in Kosovo. This can take up to a minute.
          </Alert>
        )}
        {source === "osm" && osm.status === "error" && (
          <Alert variant="warning" className="pp-notice">{osm.error}</Alert>
        )}
        {source === "osm" && osm.status === "ready" && (
          <Alert variant="light" className="pp-notice">
            Live data from OpenStreetMap. Routes are mapped by volunteers, so details vary. Difficulty is shown only where the map has it.
          </Alert>
        )}

        {!loading && !(source === "osm" && osm.status === "error") && <TrailList trails={list} />}

        {source === "osm" && visible.length > shown && (
          <div className="text-center mt-4">
            <Button variant="outline-primary" onClick={() => setShown(shown + PAGE_SIZE)}>
              Show more routes
            </Button>
          </div>
        )}
      </Container>
    </>
  );
}
