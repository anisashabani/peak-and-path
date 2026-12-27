import { useState } from "react";
import { Alert, Button, Col, Row } from "react-bootstrap";
import TrailCard from "./TrailCard.jsx";

const PAGE_SIZE = 24;

export default function TrailList({ trails }) {
  const [shown, setShown] = useState(PAGE_SIZE);

  if (trails.length === 0) {
    return (
      <Alert variant="secondary">
        No trails match these filters. Try a wider search or clear the filters.
      </Alert>
    );
  }

  const visible = trails.slice(0, shown);

  return (
    <>
      <Row xs={1} md={2} xl={3} className="g-4">
        {visible.map((trail) => (
          <Col key={trail.id}>
            <TrailCard trail={trail} />
          </Col>
        ))}
      </Row>

      {shown < trails.length && (
        <div className="text-center mt-4">
          <p className="text-secondary mb-2">
            Showing {visible.length} of {trails.length}
          </p>
          <Button variant="outline-primary" onClick={() => setShown(shown + PAGE_SIZE)}>
            Show more
          </Button>
        </div>
      )}
    </>
  );
}
