import { Alert, Button, Spinner } from "react-bootstrap";

export default function StatusMessage({ loading, error, onRetry }) {
  if (loading) {
    return (
      <div className="d-flex align-items-center gap-2 my-4" role="status">
        <Spinner animation="border" size="sm" aria-hidden="true" />
        <span>Loading routes...</span>
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="danger" className="my-4">
        <p className="mb-3">{error}</p>
        {onRetry && (
          <Button variant="outline-danger" onClick={onRetry}>
            Try again
          </Button>
        )}
      </Alert>
    );
  }

  return null;
}
