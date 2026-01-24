import { useState, useCallback, useEffect } from 'react';

/**
 * Hook for communicating with iOS native app via WKWebView message handlers
 */
export function useIOSBridge() {
  // Detect if running in iOS WKWebView
  const isIOSApp = typeof window !== 'undefined' &&
    window.webkit?.messageHandlers?.drawingBridge !== undefined;

  // Drawing state (synced with iOS)
  const [drawingEnabled, setDrawingEnabled] = useState(true);
  const [tool, setTool] = useState('pencil');
  const [strokeWidth, setStrokeWidth] = useState(3);
  const [strokeOpacity, setStrokeOpacity] = useState(1);
  const [strokeColor, setStrokeColor] = useState('#000000');

  // Send message to iOS app
  const sendToiOS = useCallback((action, data = {}) => {
    if (window.webkit?.messageHandlers?.drawingBridge) {
      window.webkit.messageHandlers.drawingBridge.postMessage({
        action,
        ...data
      });
    }
  }, []);

  // Update drawing enabled state
  const updateDrawingEnabled = useCallback((enabled) => {
    setDrawingEnabled(enabled);
    sendToiOS('setDrawingEnabled', { enabled });
  }, [sendToiOS]);

  // Update tool
  const updateTool = useCallback((newTool) => {
    setTool(newTool);
    sendToiOS('setTool', { tool: newTool });
  }, [sendToiOS]);

  // Update stroke width
  const updateStrokeWidth = useCallback((width) => {
    setStrokeWidth(width);
    sendToiOS('setStrokeWidth', { width });
  }, [sendToiOS]);

  // Update stroke opacity
  const updateStrokeOpacity = useCallback((opacity) => {
    setStrokeOpacity(opacity);
    sendToiOS('setStrokeOpacity', { opacity });
  }, [sendToiOS]);

  // Update stroke color
  const updateStrokeColor = useCallback((color) => {
    setStrokeColor(color);
    sendToiOS('setStrokeColor', { color });
  }, [sendToiOS]);

  // Clear drawing
  const clearDrawing = useCallback(() => {
    sendToiOS('clearDrawing');
  }, [sendToiOS]);

  // Sync initial state to iOS on mount
  useEffect(() => {
    if (isIOSApp) {
      sendToiOS('setTool', { tool });
      sendToiOS('setStrokeWidth', { width: strokeWidth });
      sendToiOS('setStrokeOpacity', { opacity: strokeOpacity });
      sendToiOS('setStrokeColor', { color: strokeColor });
      sendToiOS('setDrawingEnabled', { enabled: drawingEnabled });
    }
  }, [isIOSApp]); // Only run once on mount

  return {
    isIOSApp,
    drawingEnabled,
    setDrawingEnabled: updateDrawingEnabled,
    tool,
    setTool: updateTool,
    strokeWidth,
    setStrokeWidth: updateStrokeWidth,
    strokeOpacity,
    setStrokeOpacity: updateStrokeOpacity,
    strokeColor,
    setStrokeColor: updateStrokeColor,
    clearDrawing
  };
}
