import { useState, useCallback, useRef } from 'react';

const LOAD_TIMEOUT_MS = 5000;

export function useImageLoader() {
  const [image, setImage] = useState(null);
  const [imageData, setImageData] = useState(null);
  const [imageDimensions, setImageDimensions] = useState({ width: 0, height: 0 });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const timeoutRef = useRef(null);
  const urlRef = useRef(null);

  const loadImage = useCallback((file) => {
    if (!file) {
      setError('No file selected');
      return;
    }

    // Validate file type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    const validExtensions = ['.jpg', '.jpeg', '.png', '.webp'];
    const fileName = file.name?.toLowerCase() || '';
    const hasValidExtension = validExtensions.some(ext => fileName.endsWith(ext));

    if (!validTypes.includes(file.type) && !hasValidExtension) {
      setError('Please upload a JPG, PNG, or WebP image');
      return;
    }

    setIsLoading(true);
    setError(null);

    // Revoke previous URL if any
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
    }

    let url;
    try {
      url = URL.createObjectURL(file);
      urlRef.current = url;
    } catch (err) {
      setError('Failed to read file: ' + err.message);
      setIsLoading(false);
      return;
    }

    const img = new Image();

    // Set timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    timeoutRef.current = setTimeout(() => {
      setError('Image loading timed out.');
      setIsLoading(false);
    }, LOAD_TIMEOUT_MS);

    img.onload = () => {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;

      // Defer ImageData extraction to avoid blocking
      setTimeout(() => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0);
          const data = ctx.getImageData(0, 0, img.width, img.height);

          setImage(img);
          setImageData(data);
          setImageDimensions({ width: img.width, height: img.height });
          setError(null);
        } catch (err) {
          setError('Failed to process image: ' + err.message);
        } finally {
          setIsLoading(false);
        }
      }, 0);
    };

    img.onerror = () => {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
      setError('Failed to load image.');
      setIsLoading(false);
    };

    img.src = url;
  }, []);

  const clearImage = useCallback(() => {
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    }
    setImage(null);
    setImageData(null);
    setImageDimensions({ width: 0, height: 0 });
    setError(null);
  }, []);

  return {
    image,
    imageData,
    imageDimensions,
    isLoading,
    error,
    loadImage,
    clearImage
  };
}
