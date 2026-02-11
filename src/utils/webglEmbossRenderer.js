/**
 * WebGL emboss renderer - "emboss in all directions" effect
 * Creates a relief-like appearance highlighting form and structure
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
  uniform float u_strength;
  uniform float u_embossColor;
  varying vec2 v_texCoord;

  float getGray(vec2 pos) {
    vec3 color = texture2D(u_image, pos).rgb;
    return dot(color, vec3(0.299, 0.587, 0.114));
  }

  void main() {
    vec2 onePixel = 1.0 / u_textureSize;

    // Sample 3x3 neighborhood for gradient calculation
    // Using simple gradient (like Krita) rather than full Sobel for finer results
    float l  = getGray(v_texCoord + onePixel * vec2(-1,  0));
    float r  = getGray(v_texCoord + onePixel * vec2( 1,  0));
    float t  = getGray(v_texCoord + onePixel * vec2( 0, -1));
    float b  = getGray(v_texCoord + onePixel * vec2( 0,  1));

    // Simple gradient (finer than Sobel)
    float gx = r - l;
    float gy = b - t;

    // Emboss in all directions using multiple light angles
    // Average contributions from 4 directions for omnidirectional effect
    float e1 = gx * 0.707 + gy * 0.707;   // 45 degrees
    float e2 = gx * 0.707 - gy * 0.707;   // 135 degrees
    float e3 = -gx * 0.707 + gy * 0.707;  // 225 degrees
    float e4 = -gx * 0.707 - gy * 0.707;  // 315 degrees

    // Combine: take the strongest emboss signal
    float emboss = max(max(abs(e1), abs(e2)), max(abs(e3), abs(e4)));

    // Apply strength - scale for finer control (0.5 to 2.0 range)
    float scaledStrength = 0.5 + (u_strength / 100.0) * 1.5;
    emboss = emboss * scaledStrength;

    // Emboss color controls how dark the emboss lines can get
    // u_embossColor: 0 = full black (0.0), 1 = light gray (0.7)
    float minGray = mix(0.0, 0.7, u_embossColor);

    // Apply emboss to white background (subtract to create dark lines)
    float result = 1.0 - emboss;

    // Clamp: darks limited by embossColor, lights limited by 1.0
    result = clamp(result, minGray, 1.0);

    gl_FragColor = vec4(result, result, result, 1.0);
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
  lastImage = null;

  // Create shaders
  const vertexShader = gl.createShader(gl.VERTEX_SHADER);
  gl.shaderSource(vertexShader, vertexShaderSource);
  gl.compileShader(vertexShader);
  if (!gl.getShaderParameter(vertexShader, gl.COMPILE_STATUS)) {
    console.error('Emboss vertex shader error:', gl.getShaderInfoLog(vertexShader));
    return false;
  }

  const fragmentShader = gl.createShader(gl.FRAGMENT_SHADER);
  gl.shaderSource(fragmentShader, fragmentShaderSource);
  gl.compileShader(fragmentShader);
  if (!gl.getShaderParameter(fragmentShader, gl.COMPILE_STATUS)) {
    console.error('Emboss fragment shader error:', gl.getShaderInfoLog(fragmentShader));
    return false;
  }

  program = gl.createProgram();
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error('Emboss program link error:', gl.getProgramInfoLog(program));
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

/**
 * Render emboss effect directly to canvas
 * @param {HTMLCanvasElement} canvas - Target canvas
 * @param {HTMLImageElement} image - Source image
 * @param {number} strength - Emboss strength (0-100, maps to 0.5-2.0)
 * @param {Object} panOffset - {x, y} pan offset
 * @param {number} zoom - Zoom level
 * @param {Object} imageDimensions - {width, height}
 * @param {number} embossColor - Emboss line lightness (0=black, 1=light gray)
 */
export function renderEmbossWebGL(canvas, image, strength, panOffset, zoom, imageDimensions, embossColor = 0) {
  if (!initGL(canvas)) return false;

  const { width, height } = canvas;
  gl.viewport(0, 0, width, height);

  // Clear to white background
  gl.clearColor(1.0, 1.0, 1.0, 1.0);
  gl.clear(gl.COLOR_BUFFER_BIT);

  if (!image) return true;

  gl.useProgram(program);

  // Update texture only if image changed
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
  gl.uniform1f(gl.getUniformLocation(program, 'u_strength'), strength);
  gl.uniform1f(gl.getUniformLocation(program, 'u_embossColor'), Math.max(0, Math.min(1, embossColor)));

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

export function clearEmbossCache() {
  lastImage = null;
}
