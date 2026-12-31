// Imports
import { useEffect, useRef, useState } from "react";
import { Modal } from "react-bootstrap";
import { FiRotateCcw, FiZoomIn, FiZoomOut } from "react-icons/fi";

// Image Utilities
import {
  LOGO_SIZE,
  MAX_IMAGE_PIXELS,
  restrictPosition,
  drawLogo,
  compressLogo,
} from "../utils/imageUtils";

// Styles
import "../styles/LogoCropModal.css";

function LogoCropModal({ file, onClose, onConfirm }) {
  // Image References
  const canvasRef = useRef(null);
  const dragRef = useRef(null);

  // Image and Crop States
  const [image, setImage] = useState(null);
  const [mode, setMode] = useState("fit");
  const [zoom, setZoom] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });

  // Loading and Error States
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Load Selected Image
  useEffect(() => {
    const imageUrl = URL.createObjectURL(file);
    const selectedImage = new Image();

    let active = true;

    selectedImage.onload = () => {
      if (!active) return;

      const totalPixels =
        selectedImage.naturalWidth *
        selectedImage.naturalHeight;

      if (totalPixels > MAX_IMAGE_PIXELS) {
        setError("Image resolution is too large");
        setLoading(false);
        return;
      }

      setImage(selectedImage);
      setLoading(false);
    };

    selectedImage.onerror = () => {
      if (!active) return;

      setError("Unable to open the selected image");
      setLoading(false);
    };

    selectedImage.src = imageUrl;

    return () => {
      active = false;
      selectedImage.onload = null;
      selectedImage.onerror = null;

      URL.revokeObjectURL(imageUrl);
    };
  }, [file]);

  // Update Crop Preview
  useEffect(() => {
    if (!image || !canvasRef.current) return;

    drawLogo(
      canvasRef.current,
      image,
      mode,
      zoom,
      position,
    );
  }, [image, mode, zoom, position]);

  // Change Image Mode
  function handleModeChange(value) {
    setMode(value);
    setZoom(1);
    setPosition({ x: 0, y: 0 });
    setError("");
  }

  // Change Image Zoom
  function handleZoomChange(event) {
    const value = Number(event.target.value);

    setZoom(value);

    setPosition((previous) =>
      restrictPosition(image, mode, value, previous),
    );
  }

  // Start Image Drag
  function handlePointerDown(event) {
    if (!image || saving) return;

    event.currentTarget.setPointerCapture(event.pointerId);

    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      x: position.x,
      y: position.y,
    };
  }

  // Move Image Inside Crop Area
  function handlePointerMove(event) {
    if (
      !dragRef.current ||
      !image ||
      dragRef.current.pointerId !== event.pointerId
    ) {
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const scale = LOGO_SIZE / rect.width;

    const x =
      dragRef.current.x +
      (event.clientX - dragRef.current.startX) * scale;

    const y =
      dragRef.current.y +
      (event.clientY - dragRef.current.startY) * scale;

    setPosition(
      restrictPosition(image, mode, zoom, { x, y }),
    );
  }

  // Stop Image Drag
  function handlePointerUp() {
    dragRef.current = null;
  }

  // Move Image Using Keyboard
  function handleKeyDown(event) {
    if (!image || saving) return;

    const directions = {
      ArrowLeft: { x: -10, y: 0 },
      ArrowRight: { x: 10, y: 0 },
      ArrowUp: { x: 0, y: -10 },
      ArrowDown: { x: 0, y: 10 },
    };

    const direction = directions[event.key];

    if (!direction) return;

    event.preventDefault();

    setPosition((previous) =>
      restrictPosition(image, mode, zoom, {
        x: previous.x + direction.x,
        y: previous.y + direction.y,
      }),
    );
  }

  // Reset Image Settings
  function handleReset() {
    setMode("fit");
    setZoom(1);
    setPosition({ x: 0, y: 0 });
    setError("");
  }

  // Save Cropped Logo
  async function handleSave() {
    if (!image || saving) return;

    try {
      setSaving(true);
      setError("");

      const compressedFile = await compressLogo(
        image,
        mode,
        zoom,
        position,
      );

      onConfirm(compressedFile);
    } catch (error) {
      setError(error.message || "Unable to process logo");
    } finally {
      setSaving(false);
    }
  }

  // Frontend UI
  return (
    <>
      <Modal
        show
        centered
        onHide={saving ? undefined : onClose}
        backdrop={saving ? "static" : true}
        keyboard={!saving}
        className="logo-crop-modal"
      >
        <Modal.Header closeButton={!saving}>
          <Modal.Title>Edit business logo</Modal.Title>
        </Modal.Header>

        <Modal.Body>
          {loading && (
            <div className="logo-crop-loading">
              Loading image...
            </div>
          )}

          {!loading && image && (
            <>
              {/* Image Preview */}
              <div className="logo-crop-preview">
                <canvas
                  ref={canvasRef}
                  width={LOGO_SIZE}
                  height={LOGO_SIZE}
                  tabIndex={0}
                  aria-label="Logo crop preview. Use arrow keys to move the image."
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  onLostPointerCapture={handlePointerUp}
                  onKeyDown={handleKeyDown}
                />
              </div>

              <p className="logo-crop-hint">
                Drag the image to adjust its position.
              </p>

              {/* Image Mode */}
              <div className="logo-crop-modes">
                <button
                  type="button"
                  className={mode === "fit" ? "active" : ""}
                  onClick={() => handleModeChange("fit")}
                  disabled={saving}
                  aria-pressed={mode === "fit"}
                >
                  Fit logo
                </button>

                <button
                  type="button"
                  className={mode === "fill" ? "active" : ""}
                  onClick={() => handleModeChange("fill")}
                  disabled={saving}
                  aria-pressed={mode === "fill"}
                >
                  Fill frame
                </button>
              </div>

              {/* Zoom Controls */}
              <div className="logo-crop-zoom">
                <FiZoomOut aria-hidden="true" />

                <input
                  type="range"
                  min="1"
                  max="4"
                  step="0.05"
                  value={zoom}
                  onChange={handleZoomChange}
                  disabled={saving}
                  aria-label="Logo zoom"
                />

                <FiZoomIn aria-hidden="true" />
              </div>

              {/* Image Information */}
              <div className="logo-crop-info">
                <span>512 × 512 px · Max 500 KB</span>

                <button
                  type="button"
                  onClick={handleReset}
                  disabled={saving}
                >
                  <FiRotateCcw />
                  Reset
                </button>
              </div>
            </>
          )}

          {error && (
            <div className="logo-crop-error" role="alert">
              {error}
            </div>
          )}
        </Modal.Body>

        <Modal.Footer>
          <button
            type="button"
            className="logo-crop-cancel"
            onClick={onClose}
            disabled={saving}
          >
            Cancel
          </button>

          <button
            type="button"
            className="logo-crop-save"
            onClick={handleSave}
            disabled={loading || saving || !image}
          >
            {saving ? "Processing..." : "Use logo"}
          </button>
        </Modal.Footer>
      </Modal>
    </>
  );
}

export default LogoCropModal;