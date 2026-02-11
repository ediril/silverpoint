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
  uniform float u_backgroundColor;
  uniform float u_embossColor;
  varying vec2 v_texCoord;

  float getGray(vec2 pos) {
    vec3 color = texture2D(u_image, pos).rgb;
    return dot(color, vec3(0.299, 0.587, 0.114));
  }

  void main() {
    vec2 onePixel = 1.0 / u_textureSize;

    // Sample 3x3 neighborhood for Sobel operator
    float tl = getGray(v_texCoord + onePixel * vec2(-1, -1));
    float t  = getGray(v_texCoord + onePixel * vec2( 0, -1));
    float tr = getGray(v_texCoord + onePixel * vec2( 1, -1));
    float l  = getGray(v_texCoord + onePixel * vec2(-1,  0));
    float r  = getGray(v_texCoord + onePixel * vec2( 1,  0));
    float bl = getGray(v_texCoord + onePixel * vec2(-1,  1));
    float b  = getGray(v_texCoord + onePixel * vec2( 0,  1));
    float br = getGray(v_texCoord + onePixel * vec2( 1,  1));

    // Sobel gradients
    float gx = -tl + tr - 2.0*l + 2.0*r - bl + br;
    float gy = -tl - 2.0*t - tr + bl + 2.0*b + br;

    // Emboss in all directions: combine gradients for omnidirectional effect
    // This creates highlights where gradients point toward light, shadows where away
    // Using a 45-degree light direction (1, 1) normalized, combined with magnitude
    float lightX = 0.707;
    float lightY = 0.707;
    float emboss = (gx * lightX + gy * lightY) * u_strength;

    // Also add gradient magnitude for areas perpendicular to light
    float mag = sqrt(gx*gx + gy*gy);
    emboss = emboss + mag * u_strength * 0.3;

    // Background color (u_backgroundColor: 0 = gray 0.5, 1 = white)
    float bgGray = mix(0.5, 1.0, u_backgroundColor);

    // Emboss color controls how dark the emboss lines can get
    // u_embossColor: 0 = full black (0.0), 1 = light gray (0.7)
    float minGray = mix(0.0, 0.7, u_embossColor);

    // Apply emboss to background
    float result = bgGray + emboss;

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
 * @param {number} strength - Emboss strength (0-100, maps to 0.5-3.0)
 * @param {Object} panOffset - {x, y} pan offset
 * @param {number} zoom - Zoom level
 * @param {Object} imageDimensions - {width, height}
 * @param {number} backgroundColor - Background brightness (0=gray, 1=white)
 * @param {number} embossColor - Emboss line lightness (0=black, 1=light gray)
 */
export function renderEmbossWebGL(canvas, image, strength, panOffset, zoom, imageDimensions, backgroundColor = 1, embossColor = 0) {
  if (!initGL(canvas)) return false;

  const { width, height } = canvas;
  gl.viewport(0, 0, width, height);

  // Clear to background color
  const bgGray = 0.5 + backgroundColor * 0.5;
  gl.clearColor(bgGray, bgGray, bgGray, 1.0);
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

  // Map strength from 0-100 to 0.5-3.0
  const mappedStrength = 0.5 + (strength / 100) * 2.5;

  // Set uniforms
  gl.uniform2f(gl.getUniformLocation(program, 'u_resolution'), width, height);
  gl.uniform2f(gl.getUniformLocation(program, 'u_translation'), panOffset.x, panOffset.y);
  gl.uniform1f(gl.getUniformLocation(program, 'u_scale'), zoom);
  gl.uniform2f(gl.getUniformLocation(program, 'u_imageSize'), imageDimensions.width, imageDimensions.height);
  gl.uniform2f(gl.getUniformLocation(program, 'u_textureSize'), imageDimensions.width, imageDimensions.height);
  gl.uniform1f(gl.getUniformLocation(program, 'u_strength'), mappedStrength);
  gl.uniform1f(gl.getUniformLocation(program, 'u_backgroundColor'), Math.max(0, Math.min(1, backgroundColor)));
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
