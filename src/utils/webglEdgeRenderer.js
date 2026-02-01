/**
 * WebGL edge renderer - renders directly to canvas, no CPU readback
 */

const vertexShaderSource = `
  attribute vec2 a_position;
  attribute vec2 a_texCoord;
  varying vec2 v_texCoord;
  uniform vec2 u_resolution;
  uniform vec2 u_translation;
  uniform float u_scale;
  uniform vec2 u_imageSize;

  void main() {
    // Apply pan and zoom transform
    vec2 pos = a_position * u_imageSize;
    pos = pos * u_scale + u_translation;

    // Convert to clip space
    vec2 clipSpace = (pos / u_resolution) * 2.0 - 1.0;
    gl_Position = vec4(clipSpace * vec2(1, -1), 0, 1);
    v_texCoord = a_texCoord;
  }
`;

const fragmentShaderSource = `
  precision highp float;
  uniform sampler2D u_image;
  uniform vec2 u_textureSize;
  uniform float u_threshold;
  uniform float u_contrast;
  varying vec2 v_texCoord;

  // Get grayscale value with Gaussian blur
  // Blur radius scales with threshold to smooth out fine details at higher thresholds
  float getBlurredGray(vec2 pos, float blurRadius, float levels) {
    vec2 onePixel = 1.0 / u_textureSize;

    if (blurRadius < 0.5) {
      // No blur for low threshold
      float g = dot(texture2D(u_image, pos).rgb, vec3(0.299, 0.587, 0.114));
      g = clamp(0.5 + (g - 0.5) * max(0.25, u_contrast), 0.0, 1.0);
      return floor(g * levels) / levels;
    }

    // 5x5 Gaussian kernel weights (sigma ~1.0)
    float sum = 0.0;
    float weight = 0.0;

    for (float dy = -2.0; dy <= 2.0; dy += 1.0) {
      for (float dx = -2.0; dx <= 2.0; dx += 1.0) {
        vec2 offset = vec2(dx, dy) * blurRadius;
        float g = dot(texture2D(u_image, pos + onePixel * offset).rgb, vec3(0.299, 0.587, 0.114));
        g = clamp(0.5 + (g - 0.5) * max(0.25, u_contrast), 0.0, 1.0);
        // Gaussian weight approximation
        float d = length(vec2(dx, dy));
        float w = exp(-d * d / 2.0);
        sum += g * w;
        weight += w;
      }
    }

    float gray = sum / weight;
    return floor(gray * levels) / levels;
  }

  float getSobel(vec2 center, float blurRadius, float levels) {
    vec2 onePixel = 1.0 / u_textureSize;

    // Keep Sobel at 1-pixel sampling for thin lines
    // The blur handles smoothing, Sobel detects edges in the blurred image
    float tl = getBlurredGray(center + onePixel * vec2(-1, -1), blurRadius, levels);
    float t  = getBlurredGray(center + onePixel * vec2( 0, -1), blurRadius, levels);
    float tr = getBlurredGray(center + onePixel * vec2( 1, -1), blurRadius, levels);
    float l  = getBlurredGray(center + onePixel * vec2(-1,  0), blurRadius, levels);
    float r  = getBlurredGray(center + onePixel * vec2( 1,  0), blurRadius, levels);
    float bl = getBlurredGray(center + onePixel * vec2(-1,  1), blurRadius, levels);
    float b  = getBlurredGray(center + onePixel * vec2( 0,  1), blurRadius, levels);
    float br = getBlurredGray(center + onePixel * vec2( 1,  1), blurRadius, levels);

    float gx = -tl + tr - 2.0*l + 2.0*r - bl + br;
    float gy = -tl - 2.0*t - tr + bl + 2.0*b + br;
    return sqrt(gx*gx + gy*gy);
  }

  void main() {
    vec2 onePixel = 1.0 / u_textureSize;

    // Threshold and blur radius both scale with the slider
    // Higher threshold = more blur = focus on major features only
    float t = u_threshold / 100.0;
    float blurRadius = pow(t, 1.15) * 3.0; // 0 to ~3px blur radius
    float levels = mix(32.0, 10.0, t);     // more detail at high sensitivity

    // Hysteresis thresholds: keep connected weak edges near strong edges
    float low = mix(0.06, 0.18, t);
    float high = low + mix(0.10, 0.22, t);

    float mag = getSobel(v_texCoord, blurRadius, levels);
    float strong = step(high, mag);
    float weak = step(low, mag);

    float strongNeighbor = 0.0;
    strongNeighbor = max(strongNeighbor, step(high, getSobel(v_texCoord + onePixel * vec2(-1.0,  0.0), blurRadius, levels)));
    strongNeighbor = max(strongNeighbor, step(high, getSobel(v_texCoord + onePixel * vec2( 1.0,  0.0), blurRadius, levels)));
    strongNeighbor = max(strongNeighbor, step(high, getSobel(v_texCoord + onePixel * vec2( 0.0, -1.0), blurRadius, levels)));
    strongNeighbor = max(strongNeighbor, step(high, getSobel(v_texCoord + onePixel * vec2( 0.0,  1.0), blurRadius, levels)));

    float keep = max(strong, weak * strongNeighbor);

    // Edge strength in [0..1] (slightly feathered so it doesn't look harsh/pixelly).
    float strength = keep * smoothstep(low, high, mag);

    // Opaque output: white background with black edges.
    float gray = mix(1.0, 0.0, strength);
    gl_FragColor = vec4(gray, gray, gray, 1.0);
  }
`;

let gl = null;
let program = null;
let positionBuffer = null;
let texCoordBuffer = null;
let texture = null;
let currentCanvas = null;
let lastImage = null;

function initGL(canvas) {
  if (currentCanvas === canvas && gl) return true;

  gl = canvas.getContext('webgl', {
    preserveDrawingBuffer: true,
    antialias: false,
    alpha: true,
    premultipliedAlpha: true
  });

  if (!gl) return false;
  currentCanvas = canvas;
  // Texture cache is per WebGL context; reset when switching canvases/contexts.
  lastImage = null;

  // Create shaders
  const vertexShader = gl.createShader(gl.VERTEX_SHADER);
  gl.shaderSource(vertexShader, vertexShaderSource);
  gl.compileShader(vertexShader);
  if (!gl.getShaderParameter(vertexShader, gl.COMPILE_STATUS)) {
    console.error('Vertex shader error:', gl.getShaderInfoLog(vertexShader));
    return false;
  }

  const fragmentShader = gl.createShader(gl.FRAGMENT_SHADER);
  gl.shaderSource(fragmentShader, fragmentShaderSource);
  gl.compileShader(fragmentShader);
  if (!gl.getShaderParameter(fragmentShader, gl.COMPILE_STATUS)) {
    console.error('Fragment shader error:', gl.getShaderInfoLog(fragmentShader));
    return false;
  }

  program = gl.createProgram();
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error('Program link error:', gl.getProgramInfoLog(program));
    return false;
  }

  // Create buffers
  positionBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
    0, 0, 1, 0, 0, 1,
    0, 1, 1, 0, 1, 1
  ]), gl.STATIC_DRAW);

  texCoordBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, texCoordBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
    0, 0, 1, 0, 0, 1,
    0, 1, 1, 0, 1, 1
  ]), gl.STATIC_DRAW);

  texture = gl.createTexture();

  return true;
}

// Render edges directly from Image element - no getImageData() needed
export function renderEdgesWebGL(canvas, image, threshold, contrast, panOffset, zoom, imageDimensions) {
  if (!initGL(canvas)) return false;

  const { width, height } = canvas;
  gl.viewport(0, 0, width, height);

  // Clear to white background (edge-only view)
  gl.clearColor(1.0, 1.0, 1.0, 1.0);
  gl.clear(gl.COLOR_BUFFER_BIT);

  if (!image) return true;

  gl.useProgram(program);

  // Update texture only if image changed - upload directly from Image element (fast!)
  if (lastImage !== image) {
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    lastImage = image;
  }

  // Set uniforms
  gl.uniform2f(gl.getUniformLocation(program, 'u_resolution'), width, height);
  gl.uniform2f(gl.getUniformLocation(program, 'u_translation'), panOffset.x, panOffset.y);
  gl.uniform1f(gl.getUniformLocation(program, 'u_scale'), zoom);
  gl.uniform2f(gl.getUniformLocation(program, 'u_imageSize'), imageDimensions.width, imageDimensions.height);
  gl.uniform2f(gl.getUniformLocation(program, 'u_textureSize'), imageDimensions.width, imageDimensions.height);
  gl.uniform1f(gl.getUniformLocation(program, 'u_threshold'), threshold);
  gl.uniform1f(gl.getUniformLocation(program, 'u_contrast'), contrast);

  // Bind texture
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.uniform1i(gl.getUniformLocation(program, 'u_image'), 0);

  // Set up position attribute
  const positionLoc = gl.getAttribLocation(program, 'a_position');
  gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
  gl.enableVertexAttribArray(positionLoc);
  gl.vertexAttribPointer(positionLoc, 2, gl.FLOAT, false, 0, 0);

  // Set up texCoord attribute
  const texCoordLoc = gl.getAttribLocation(program, 'a_texCoord');
  gl.bindBuffer(gl.ARRAY_BUFFER, texCoordBuffer);
  gl.enableVertexAttribArray(texCoordLoc);
  gl.vertexAttribPointer(texCoordLoc, 2, gl.FLOAT, false, 0, 0);

  // Draw
  gl.drawArrays(gl.TRIANGLES, 0, 6);

  return true;
}

export function clearWebGLCache() {
  lastImage = null;
}
