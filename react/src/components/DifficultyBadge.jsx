import { Badge } from "react-bootstrap";
import "./DifficultyBadge.css";

// Eksportohet sepse TrailFilters i merr emrat e niveleve prej këtu
export const DIFFICULTY = {
  easy: { label: "Easy", icon: "▲" },
  moderate: { label: "Moderate", icon: "▲▲" },
  hard: { label: "Hard", icon: "▲▲▲" },
  expert: { label: "Expert", icon: "▲▲▲▲" }
};

export default function DifficultyBadge({ difficulty }) {
  const level = DIFFICULTY[difficulty];

  if (!level) {
    return (
      <Badge bg="" className="diff-badge diff-badge--none">
        Not rated
      </Badge>
    );
  }

  return (
    <Badge bg="" className={`diff-badge diff-badge--${difficulty}`}>
      <span className="diff-badge__icon" aria-hidden="true">{level.icon}</span>
      {level.label}
    </Badge>
  );
}
