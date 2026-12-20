// Mesazhi i gjendjes: shfaq Spinner gjatë ngarkimit ose Alert kur ka gabim.
// Komponenti nuk ka state: çka shfaq varet vetëm nga props.
import { Alert, Button, Spinner } from "react-bootstrap";

export default function StatusMessage({ loading, error, onRetry }) {
  // 1. Gjatë ngarkimit shfaqet Spinner
  if (loading) {
    return (
      <div className="d-flex align-items-center gap-2 my-4" role="status">
        <Spinner animation="border" size="sm" aria-hidden="true" />
        <span>Loading routes...</span>
      </div>
    );
  }

  // 2. Kur ka gabim shfaqet Alert me butonin Try again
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

  // 3. Në rastet e tjera nuk shfaqet asgjë
  return null;
}
