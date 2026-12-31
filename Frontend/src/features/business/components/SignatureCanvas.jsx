// Imports
import { useRef, useState } from "react";
import { Modal } from "react-bootstrap";
import {
  FiCornerUpLeft,
  FiTrash2,
  FiCheck,
} from "react-icons/fi";

// Styles
import "../styles/SignatureCanvas.css";

// Canvas Configuration
const CANVAS_WIDTH = 1024;
const CANVAS_HEIGHT = 512;
const STROKE_WIDTH = 5;
const STROKE_COLOR = "#181625";

function SignatureCanvas({
  loading = false,
  error = "",
  onClose,
  onSave,
}) {
  // Canvas and Drawing References
  const canvasRef = useRef(null);
  const strokesRef = useRef([]);
  const activeStrokeRef = useRef(null);
  const pointerRef = useRef(null);
  const exportingRef = useRef(false);

  // Drawing States
  const [strokeCount, setStrokeCount] = useState(0);
  const [drawing, setDrawing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [canvasError, setCanvasError] = useState("");

  const busy = loading || exporting;

  // Get Canvas Drawing Context
  function getContext() {
    return canvasRef.current?.getContext("2d");
  }

  // Calculate Pointer Position
  function getPoint(event) {
    const canvas = canvasRef.current;
    const bounds = canvas.getBoundingClientRect();

    return {
      x: Math.max(
        0,
        Math.min(
          CANVAS_WIDTH,
          (event.clientX - bounds.left) *
            (CANVAS_WIDTH / bounds.width),
        ),
      ),

      y: Math.max(
        0,
        Math.min(
          CANVAS_HEIGHT,
          (event.clientY - bounds.top) *
            (CANVAS_HEIGHT / bounds.height),
        ),
      ),
    };
  }

  // Draw Signature Stroke
  function drawStroke(context, points) {
    if (!context || !points.length) return;

    context.strokeStyle = STROKE_COLOR;
    context.fillStyle = STROKE_COLOR;
    context.lineWidth = STROKE_WIDTH;
    context.lineCap = "round";
    context.lineJoin = "round";

    context.beginPath();

    if (points.length === 1) {
      context.arc(
        points[0].x,
        points[0].y,
        STROKE_WIDTH / 2,
        0,
        Math.PI * 2,
      );

      context.fill();

      return;
    }

    context.moveTo(points[0].x, points[0].y);

    for (let index = 1; index < points.length; index++) {
      context.lineTo(
        points[index].x,
        points[index].y,
      );
    }

    context.stroke();
  }

  // Restore Saved Drawing Strokes
  function redrawCanvas() {
    const context = getContext();

    if (!context) return;

    context.clearRect(
      0,
      0,
      CANVAS_WIDTH,
      CANVAS_HEIGHT,
    );

    strokesRef.current.forEach((stroke) => {
      drawStroke(context, stroke);
    });
  }

  // Start Drawing
  function handlePointerDown(event) {
    if (
      busy ||
      pointerRef.current !== null ||
      event.button !== 0
    ) {
      return;
    }

    const context = getContext();

    if (!context) {
      setCanvasError("Signature drawing is unavailable");
      return;
    }

    event.preventDefault();

    const point = getPoint(event);

    pointerRef.current = event.pointerId;
    activeStrokeRef.current = [point];

    canvasRef.current.setPointerCapture(
      event.pointerId,
    );

    setDrawing(true);
    setCanvasError("");

    drawStroke(context, [point]);
  }

  // Continue Drawing
  function handlePointerMove(event) {
    if (
      pointerRef.current !== event.pointerId ||
      !activeStrokeRef.current
    ) {
      return;
    }

    const context = getContext();
    const points = activeStrokeRef.current;
    const previous = points[points.length - 1];
    const current = getPoint(event);

    if (
      previous.x === current.x &&
      previous.y === current.y
    ) {
      return;
    }

    points.push(current);

    drawStroke(context, [
      previous,
      current,
    ]);
  }

  // Finish Drawing Stroke
  function handlePointerUp(event) {
    if (
      pointerRef.current !== event.pointerId ||
      !activeStrokeRef.current
    ) {
      return;
    }

    handlePointerMove(event);

    strokesRef.current.push(
      activeStrokeRef.current,
    );

    activeStrokeRef.current = null;
    pointerRef.current = null;

    setDrawing(false);

    setStrokeCount(
      strokesRef.current.length,
    );
  }

  // Cancel Interrupted Drawing
  function handlePointerCancel(event) {
    if (pointerRef.current !== event.pointerId) {
      return;
    }

    activeStrokeRef.current = null;
    pointerRef.current = null;

    setDrawing(false);

    redrawCanvas();
  }

  // Undo Last Stroke
  function handleUndo() {
    if (
      busy ||
      pointerRef.current !== null ||
      !strokesRef.current.length
    ) {
      return;
    }

    strokesRef.current.pop();

    redrawCanvas();

    setStrokeCount(
      strokesRef.current.length,
    );

    setCanvasError("");
  }

  // Clear Signature
  function handleClear() {
    if (
      busy ||
      pointerRef.current !== null
    ) {
      return;
    }

    strokesRef.current = [];

    redrawCanvas();

    setStrokeCount(0);
    setCanvasError("");
  }

  // Convert Canvas Signature into Image File
  async function handleSave() {
    if (
      busy ||
      exportingRef.current ||
      pointerRef.current !== null
    ) {
      return;
    }

    if (!strokesRef.current.length) {
      setCanvasError("Please draw your signature first");
      return;
    }

    exportingRef.current = true;

    setExporting(true);
    setCanvasError("");

    let success = false;

    try {
      const blob = await new Promise(
        (resolve, reject) => {
          canvasRef.current.toBlob(
            (result) => {
              if (!result || !result.size) {
                reject(
                  new Error(
                    "Unable to create signature image",
                  ),
                );

                return;
              }

              resolve(result);
            },
            "image/png",
          );
        },
      );

      // Prepare Signature Image for Compression
      const file = new File(
        [blob],
        "drawn-signature.png",
        {
          type: "image/png",
        },
      );

      success = (await onSave(file)) === true;
    } catch (error) {
      setCanvasError(
        error.message ||
          "Unable to save signature",
      );
    } finally {
      exportingRef.current = false;
      setExporting(false);
    }

    if (success) {
      onClose();
    }
  }

  // Close Drawing Modal
  function handleClose() {
    if (
      busy ||
      exportingRef.current
    ) {
      return;
    }

    onClose();
  }

  // Frontend UI
  return (
    <>
      <Modal
        show
        onHide={handleClose}
        centered
        backdrop="static"
        keyboard={!busy}
        className="signature-canvas-modal"
      >
        {/* Modal Header */}
        <Modal.Header closeButton={!busy}>
          <Modal.Title>
            Draw signature
          </Modal.Title>
        </Modal.Header>

        <Modal.Body>
          <p className="signature-canvas-description">
            Draw your authorized signature using your
            mouse or finger.
          </p>

          {/* Signature Drawing Area */}
          <div className="signature-canvas-wrapper">
            <canvas
              ref={canvasRef}
              width={CANVAS_WIDTH}
              height={CANVAS_HEIGHT}
              className="signature-canvas"
              aria-label="Signature drawing area"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerCancel}
              onLostPointerCapture={
                handlePointerCancel
              }
            >
              Signature drawing is unavailable in
              this browser. Please upload an image.
            </canvas>
          </div>

          {/* Drawing Actions */}
          <div className="signature-canvas-tools">
            <button
              type="button"
              className="signature-canvas-tool-btn"
              onClick={handleUndo}
              disabled={
                busy ||
                drawing ||
                !strokeCount
              }
            >
              <FiCornerUpLeft aria-hidden="true" />
              Undo
            </button>

            <button
              type="button"
              className="signature-canvas-clear-btn"
              onClick={handleClear}
              disabled={
                busy ||
                drawing ||
                !strokeCount
              }
            >
              <FiTrash2 aria-hidden="true" />
              Clear
            </button>
          </div>

          {/* Drawing Information */}
          <p className="signature-canvas-hint">
            Your signature will be saved with a
            transparent background.
          </p>

          {/* Signature Error */}
          {(canvasError || error) && (
            <p
              className="signature-canvas-error"
              role="alert"
            >
              {canvasError || error}
            </p>
          )}
        </Modal.Body>

        {/* Modal Actions */}
        <Modal.Footer>
          <div className="signature-canvas-actions">
            <button
              type="button"
              className="signature-canvas-cancel-btn"
              onClick={handleClose}
              disabled={busy}
            >
              Cancel
            </button>

            <button
              type="button"
              className="signature-canvas-save-btn"
              onClick={handleSave}
              disabled={
                busy ||
                drawing ||
                !strokeCount
              }
            >
              <FiCheck aria-hidden="true" />

              {busy
                ? "Processing..."
                : "Use signature"}
            </button>
          </div>
        </Modal.Footer>
      </Modal>
    </>
  );
}

export default SignatureCanvas;