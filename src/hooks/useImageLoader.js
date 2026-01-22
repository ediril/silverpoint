import { useState, useCallback } from 'react';

/**
 * Hook for handling image loading from files
 * Stores the original image and its ImageData for processing
 */
export function useImageLoader() {
  const [image, setImage] = useState(null);
  const [imageData, setImageData] = useState(null);
  const [imageDimensions, setImageDimensions] = useState({ width: 0, height: 0 });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadImage = useCallback((file) => {
    if (!file) return;

    // Validate file type
    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      setError('Please upload a JPG, PNG, or WebP image');
      return;
    }

    setIsLoading(true);
    setError(null);

    const reader = new FileReader();

    reader.onload = (e) => {
      const img = new Image();

      img.onload = () => {
        // Create an offscreen canvas to get ImageData
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);

        const data = ctx.getImageData(0, 0, img.width, img.height);

        setImage(img);
        setImageData(data);
        setImageDimensions({ width: img.width, height: img.height });
        setIsLoading(false);
      };

      img.onerror = () => {
        setError('Failed to load image');
        setIsLoading(false);
      };

      img.src = e.target.result;
    };

    reader.onerror = () => {
      setError('Failed to read file');
      setIsLoading(false);
    };

    reader.readAsDataURL(file);
  }, []);

  const clearImage = useCallback(() => {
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
