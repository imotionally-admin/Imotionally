import { getPlacementStyle, getPlacementText } from "@/lib/personalization/render";
import styles from "./PageTextOverlay.module.css";

const SHOW_DEBUG_BOXES = false;

export default function PageTextOverlay({ placements, canvas, characters }) {
  if (!placements.length) return null;

  return (
    <div className={styles.overlay}>
      {placements.map((placement) => (
        <p
          key={placement.id}
          className={`${styles.line} ${SHOW_DEBUG_BOXES ? styles.debug : ""}`}
          style={getPlacementStyle(placement, canvas)}
        >
          <span className={styles.lineText}>
            {getPlacementText(placement, characters)}
          </span>
        </p>
      ))}
    </div>
  );
}