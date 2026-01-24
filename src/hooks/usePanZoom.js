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

  // Touch gesture state
  const lastTouchDistance = useRef(0);
  const lastTouchCenter = useRef({ x: 0, y: 0 });
  const isTouching = useRef(false);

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

  /**
   * Get distance between two touch points
   */
  const getTouchDistance = (touches) => {
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.sqrt(dx * dx + dy * dy);
  };

  /**
   * Get center point between two touches
   */
  const getTouchCenter = (touches, rect) => {
    return {
      x: (touches[0].clientX + touches[1].clientX) / 2 - rect.left,
      y: (touches[0].clientY + touches[1].clientY) / 2 - rect.top
    };
  };

  /**
   * Handle touch start for pinch-zoom and pan
   */
  const handleTouchStart = useCallback((e) => {
    if (e.touches.length === 2) {
      e.preventDefault();
      lastTouchDistance.current = getTouchDistance(e.touches);
      const rect = e.currentTarget.getBoundingClientRect();
      lastTouchCenter.current = getTouchCenter(e.touches, rect);
      isTouching.current = true;
    } else if (e.touches.length === 1) {
      isTouching.current = true;
      lastTouchCenter.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY
      };
    }
  }, []);

  /**
   * Handle touch move for pinch-zoom and pan
   */
  const handleTouchMove = useCallback((e) => {
    if (!isTouching.current) return;

    if (e.touches.length === 2) {
      e.preventDefault();
      const rect = e.currentTarget.getBoundingClientRect();
      const newDistance = getTouchDistance(e.touches);
      const newCenter = getTouchCenter(e.touches, rect);

      // Calculate zoom
      const scale = newDistance / lastTouchDistance.current;
      const newZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom * scale));

      if (newZoom !== zoom) {
        // Zoom centered on pinch center
        const imageX = (newCenter.x - panOffset.x) / zoom;
        const imageY = (newCenter.y - panOffset.y) / zoom;
        const newOffsetX = newCenter.x - imageX * newZoom;
        const newOffsetY = newCenter.y - imageY * newZoom;

        setZoom(newZoom);
        setPanOffset({ x: newOffsetX, y: newOffsetY });
      }

      lastTouchDistance.current = newDistance;
      lastTouchCenter.current = newCenter;
    } else if (e.touches.length === 1) {
      // Single finger pan
      const deltaX = e.touches[0].clientX - lastTouchCenter.current.x;
      const deltaY = e.touches[0].clientY - lastTouchCenter.current.y;

      setPanOffset(prev => ({
        x: prev.x + deltaX,
        y: prev.y + deltaY
      }));

      lastTouchCenter.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY
      };
    }
  }, [zoom, panOffset]);

  /**
   * Handle touch end
   */
  const handleTouchEnd = useCallback((e) => {
    if (e.touches.length === 0) {
      isTouching.current = false;
    } else if (e.touches.length === 1) {
      // Switched from pinch to single finger
      lastTouchCenter.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY
      };
    }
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
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
    setZoom,
    setPanOffset
  };
}
