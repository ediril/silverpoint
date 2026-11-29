import { useRef, useEffect, useCallback, useState } from 'react';
import { drawLoomis, getLoomisHandles, getRollStemStart, dragLoomisHandle } from '../utils/loomis';

const HANDLE_HIT_PX = 14;
// Hit-test priority (small feature handles first so they win when they sit close to others)
const HANDLE_ORDER = ['eyeInner', 'eyeOuter', 'noseWing', 'mouth', 'face', 'nose', 'chin', 'roll', 'radius', 'move'];
const HANDLE_STYLE = {
  face: { color: '#ff6b6b', shape: 'diamond', title: 'Drag to turn / nod the head' },
  nose: { color: '#ff922b', shape: 'circle', title: 'Drag to the base of the nose' },
  chin: { color: '#ffd43b', shape: 'circle', title: 'Drag to the bottom of the chin' },
  eyeInner: { color: '#e599f7', shape: 'circle', size: 0.7, title: 'Drag to the inner eye corner (sets the eye line)' },
  eyeOuter: { color: '#e599f7', shape: 'circle', size: 0.7, title: 'Drag to the outer eye corner' },
  noseWing: { color: '#e599f7', shape: 'circle', size: 0.7, title: 'Drag to the edge of the nostril wing' },
  mouth: { color: '#e599f7', shape: 'circle', size: 0.7, title: 'Drag to the mouth corner (sets the mouth line)' },
  roll: { color: '#ffffff', shape: 'circle', title: 'Drag to tilt the head' },
  radius: { color: '#4dabf7', shape: 'square', title: 'Drag to resize the ball' },
  move: { color: '#4dabf7', shape: 'move', title: 'Drag to move the head' }
};

/**
 * Canvas layer with the Loomis construction. In adjust mode it is interactive:
 * handles are grabbed before the event reaches the pan/zoom container, and anything else
 * pans as usual (even when zoomed in so far that the ball fills the view).
 */
export function LoomisOverlay({ width, height, zoom, panOffset, params, options, onParamsChange }) {
  const canvasRef = useRef(null);
  const dragRef = useRef(null);
  const [hover, setHover] = useState(null);
  const adjust = options.adjust;

  const toImage = useCallback((clientX, clientY) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return [(clientX - rect.left - panOffset.x) / zoom, (clientY - rect.top - panOffset.y) / zoom];
  }, [panOffset, zoom]);

  const hitTest = useCallback((imgPt) => {
    const handles = getLoomisHandles(params, options.step);
    const hitR = HANDLE_HIT_PX / zoom;
    for (const name of HANDLE_ORDER) {
      if (!handles[name]) continue;
      const hitScale = HANDLE_STYLE[name].size ?? 1;
      const [hx, hy] = handles[name];
      if (Math.hypot(imgPt[0] - hx, imgPt[1] - hy) <= hitR * hitScale) return name;
    }
    return null;
  }, [params, zoom, options.step]);

  // Draw
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !width || !height) return;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, width, height);

    ctx.save();
    ctx.translate(panOffset.x, panOffset.y);
    ctx.scale(zoom, zoom);
    drawLoomis(ctx, params, {
      step: options.step,
      lineWidth: 1.6 / zoom,
      // Labels grow with the head on screen (zooming in makes them bigger), within readable limits
      fontSize: Math.min(Math.max(params.radius * zoom * 0.075, 13), 40) / zoom,
      mode: 'screen',
      showHidden: options.showHidden,
      showLabels: options.showLabels,
      opacity: options.lineOpacity / 100
    });
    ctx.restore();

    if (!adjust) return;

    // Handles in screen space (constant size regardless of zoom)
    const toScreen = ([x, y]) => [x * zoom + panOffset.x, y * zoom + panOffset.y];
    const handles = getLoomisHandles(params, options.step);

    if (handles.roll) {
      const stemA = toScreen(getRollStemStart(params));
      const stemB = toScreen(handles.roll);
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(stemA[0], stemA[1]);
      ctx.lineTo(stemB[0], stemB[1]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    for (const name of HANDLE_ORDER) {
      if (!handles[name]) continue;
      const [x, y] = toScreen(handles[name]);
      const { color, shape, size = 1 } = HANDLE_STYLE[name];
      const active = hover === name || dragRef.current?.handle === name;
      const s = (active ? 8 : 6.5) * size;
      ctx.beginPath();
      if (shape === 'diamond') {
        ctx.moveTo(x, y - s * 1.3);
        ctx.lineTo(x + s * 1.3, y);
        ctx.lineTo(x, y + s * 1.3);
        ctx.lineTo(x - s * 1.3, y);
        ctx.closePath();
      } else if (shape === 'square') {
        ctx.rect(x - s, y - s, s * 2, s * 2);
      } else {
        ctx.arc(x, y, s, 0, Math.PI * 2);
      }
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#111';
      ctx.stroke();
      if (shape === 'move') {
        // Plus sign marks the move handle
        const c = s * 0.6;
        ctx.beginPath();
        ctx.moveTo(x - c, y);
        ctx.lineTo(x + c, y);
        ctx.moveTo(x, y - c);
        ctx.lineTo(x, y + c);
        ctx.stroke();
      }
    }
  }, [width, height, zoom, panOffset, params, options, adjust, hover]);

  // Drag handling (window listeners so the drag survives leaving the canvas)
  const beginDrag = useCallback((handle, imgPt) => {
    dragRef.current = { handle, start: { pt: imgPt, params } };
    setHover(handle);
  }, [params]);

  useEffect(() => {
    const onMove = (clientX, clientY) => {
      const drag = dragRef.current;
      if (!drag) return false;
      onParamsChange(dragLoomisHandle(drag.handle, toImage(clientX, clientY), drag.start));
      return true;
    };
    const onMouseMove = (e) => onMove(e.clientX, e.clientY);
    const onTouchMove = (e) => {
      if (dragRef.current && e.touches.length === 1) {
        e.preventDefault();
        onMove(e.touches[0].clientX, e.touches[0].clientY);
      }
    };
    const end = () => {
      if (dragRef.current) {
        dragRef.current = null;
        setHover(null);
      }
    };
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', end);
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', end);
    window.addEventListener('touchcancel', end);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', end);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', end);
      window.removeEventListener('touchcancel', end);
    };
  }, [onParamsChange, toImage]);

  const handleMouseDown = (e) => {
    if (e.button !== 0) return;
    const pt = toImage(e.clientX, e.clientY);
    const hit = hitTest(pt);
    if (!hit) return; // let the container pan
    e.stopPropagation();
    beginDrag(hit, pt);
  };

  const handleTouchStart = (e) => {
    if (e.touches.length !== 1) return; // pinch → container zoom
    const pt = toImage(e.touches[0].clientX, e.touches[0].clientY);
    const hit = hitTest(pt);
    if (!hit) return;
    e.stopPropagation();
    beginDrag(hit, pt);
  };

  const handleHover = (e) => {
    if (dragRef.current) return;
    const hit = hitTest(toImage(e.clientX, e.clientY));
    if (hit !== hover) setHover(hit);
  };

  const cursor = hover === 'move' ? 'move' : hover ? 'pointer' : 'grab';

  return (
    <canvas
      ref={canvasRef}
      title={hover ? HANDLE_STYLE[hover].title : undefined}
      onMouseDown={adjust ? handleMouseDown : undefined}
      onMouseMove={adjust ? handleHover : undefined}
      onMouseLeave={adjust ? () => !dragRef.current && setHover(null) : undefined}
      onTouchStart={adjust ? handleTouchStart : undefined}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        cursor,
        pointerEvents: adjust ? 'auto' : 'none'
      }}
    />
  );
}
