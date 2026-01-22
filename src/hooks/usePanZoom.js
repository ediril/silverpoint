import { useState, useCallback, useRef } from 'react';

const MIN_ZOOM = 0.25;
const MAX_ZOOM = 10;
const ZOOM_SENSITIVITY = 0.004;

/**
 * Hook for managing pan and zoom state
 */
export function usePanZoom(imageDimensions, canvasSize) {
  const [zoom, setZoom] = useState(1);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const isPanning = useRef(false);
  const lastMousePos = useRef({ x: 0, y: 0 });

  /**
   * Calculate zoom and offset to fit image in canvas
   */
  const fitToView = useCallback(() => {
    if (!imageDimensions.width || !canvasSize.width) return;

    const scaleX = canvasSize.width / imageDimensions.width;
    const scaleY = canvasSize.height / imageDimensions.height;
    const newZoom = Math.min(scaleX, scaleY) * 0.95; // 5% padding

    // Center the image
    const offsetX = (canvasSize.width - imageDimensions.width * newZoom) / 2;
    const offsetY = (canvasSize.height - imageDimensions.height * newZoom) / 2;

    setZoom(Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, newZoom)));
    setPanOffset({ x: offsetX, y: offsetY });
  }, [imageDimensions, canvasSize]);

  /**
   * Handle mouse wheel for zooming
   */
  const handleWheel = useCallback((e) => {
    e.preventDefault();

    const rect = e.currentTarget.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    // Calculate zoom change
    const delta = -e.deltaY * ZOOM_SENSITIVITY;
    const newZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom * (1 + delta)));

    if (newZoom === zoom) return;

    // Zoom centered on cursor position
    const zoomRatio = newZoom / zoom;

    // Calculate the point under cursor in image space before zoom
    const imageX = (mouseX - panOffset.x) / zoom;
    const imageY = (mouseY - panOffset.y) / zoom;

    // Calculate new offset to keep the same point under cursor
    const newOffsetX = mouseX - imageX * newZoom;
    const newOffsetY = mouseY - imageY * newZoom;

    setZoom(newZoom);
    setPanOffset({ x: newOffsetX, y: newOffsetY });
  }, [zoom, panOffset]);

  /**
   * Handle mouse down for panning
   */
  const handleMouseDown = useCallback((e) => {
    if (e.button !== 0) return; // Only left mouse button
    isPanning.current = true;
    lastMousePos.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.style.cursor = 'grabbing';
  }, []);

  /**
   * Handle mouse move for panning
   */
  const handleMouseMove = useCallback((e) => {
    if (!isPanning.current) return;

    const deltaX = e.clientX - lastMousePos.current.x;
    const deltaY = e.clientY - lastMousePos.current.y;

    setPanOffset(prev => ({
      x: prev.x + deltaX,
      y: prev.y + deltaY
    }));

    lastMousePos.current = { x: e.clientX, y: e.clientY };
  }, []);

  /**
   * Handle mouse up to stop panning
   */
  const handleMouseUp = useCallback((e) => {
    isPanning.current = false;
    e.currentTarget.style.cursor = 'grab';
  }, []);

  /**
   * Handle mouse leave to stop panning
   */
  const handleMouseLeave = useCallback((e) => {
    isPanning.current = false;
    e.currentTarget.style.cursor = 'grab';
  }, []);

  return {
    zoom,
    panOffset,
    fitToView,
    handleWheel,
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
    handleMouseLeave,
    setZoom,
    setPanOffset
  };
}
