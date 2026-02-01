import { useState, useCallback, useRef } from 'react';

const LOAD_TIMEOUT_MS = 5000;

export function useImageLoader() {
  const [image, setImage] = useState(null);
  const [imageName, setImageName] = useState('');
  const [imageDimensions, setImageDimensions] = useState({ width: 0, height: 0 });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const timeoutRef = useRef(null);
  const urlRef = useRef(null);

  const clearLoadTimeout = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const revokeObjectUrlIfNeeded = useCallback(() => {
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    }
  }, []);

  const loadImageFromUrl = useCallback((url, name = '') => {
    if (!url) {
      setError('No image URL provided');
      setImageName('');
      return;
    }

    setIsLoading(true);
    setError(null);

    // Revoke previous object URL if any (URLs passed here aren't revoked)
    revokeObjectUrlIfNeeded();
    clearLoadTimeout();

    const img = new Image();
    img.crossOrigin = 'anonymous';

    timeoutRef.current = setTimeout(() => {
      setError('Image loading timed out.');
      setIsLoading(false);
    }, LOAD_TIMEOUT_MS);

    img.onload = () => {
      clearLoadTimeout();
      setImage(img);
      setImageName(name || '');
      setImageDimensions({ width: img.width, height: img.height });
      setError(null);
      setIsLoading(false);
    };

    img.onerror = () => {
      clearLoadTimeout();
      setError('Failed to load image.');
      setImageName('');
      setIsLoading(false);
    };

    img.src = url;
  }, [clearLoadTimeout, revokeObjectUrlIfNeeded]);

  const loadImage = useCallback((file) => {
    if (!file) {
      setError('No file selected');
      setImageName('');
      return;
    }

    // Validate file type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    const validExtensions = ['.jpg', '.jpeg', '.png', '.webp'];
    const fileName = file.name?.toLowerCase() || '';
    const hasValidExtension = validExtensions.some(ext => fileName.endsWith(ext));

    if (!validTypes.includes(file.type) && !hasValidExtension) {
      setError('Please upload a JPG, PNG, or WebP image');
      setImageName('');
      return;
    }

    setIsLoading(true);
    setError(null);

    // Revoke previous URL if any
    revokeObjectUrlIfNeeded();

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
    clearLoadTimeout();
    timeoutRef.current = setTimeout(() => {
      setError('Image loading timed out.');
      setIsLoading(false);
    }, LOAD_TIMEOUT_MS);

    img.onload = () => {
      clearLoadTimeout();

      // Image loaded - no need for getImageData, WebGL uploads directly from Image
      setImage(img);
      setImageName(file.name || '');
      setImageDimensions({ width: img.width, height: img.height });
      setError(null);
      setIsLoading(false);
    };

    img.onerror = () => {
      clearLoadTimeout();
      setError('Failed to load image.');
      setImageName('');
      setIsLoading(false);
    };

    img.src = url;
  }, [clearLoadTimeout, revokeObjectUrlIfNeeded]);

  const clearImage = useCallback(() => {
    revokeObjectUrlIfNeeded();
    setImage(null);
    setImageName('');
    setImageDimensions({ width: 0, height: 0 });
    setError(null);
  }, [revokeObjectUrlIfNeeded]);

  return {
    image,
    imageName,
    imageDimensions,
    isLoading,
    error,
    loadImage,
    loadImageFromUrl,
    clearImage
  };
}
