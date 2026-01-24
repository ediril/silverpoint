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

  float getGray(vec2 pos) {
    float g = dot(texture2D(u_image, pos).rgb, vec3(0.299, 0.587, 0.114));
    return floor(g * 8.0) / 8.0;
  }

  float getSobel(vec2 center) {
    vec2 onePixel = 1.0 / u_textureSize;

    float tl = getGray(center + onePixel * vec2(-1, -1));
    float t  = getGray(center + onePixel * vec2( 0, -1));
    float tr = getGray(center + onePixel * vec2( 1, -1));
    float l  = getGray(center + onePixel * vec2(-1,  0));
    float r  = getGray(center + onePixel * vec2( 1,  0));
    float bl = getGray(center + onePixel * vec2(-1,  1));
    float b  = getGray(center + onePixel * vec2( 0,  1));
    float br = getGray(center + onePixel * vec2( 1,  1));

    float gx = -tl + tr - 2.0*l + 2.0*r - bl + br;
    float gy = -tl - 2.0*t - tr + bl + 2.0*b + br;
    return sqrt(gx*gx + gy*gy);
  }

  void main() {
    vec2 onePixel = 1.0 / u_textureSize;
    float thresh = 0.475 + (u_threshold / 100.0) * 0.725;
    float mag = getSobel(v_texCoord);

    if (mag <= thresh) {
      gl_FragColor = vec4(1.0, 1.0, 1.0, 1.0);
      return;
    }

    // Count edge neighbors for noise removal
    int neighbors = 0;
    if (getSobel(v_texCoord + onePixel * vec2(-1, -1)) > thresh) neighbors++;
    if (getSobel(v_texCoord + onePixel * vec2( 0, -1)) > thresh) neighbors++;
    if (getSobel(v_texCoord + onePixel * vec2( 1, -1)) > thresh) neighbors++;
    if (getSobel(v_texCoord + onePixel * vec2(-1,  0)) > thresh) neighbors++;
    if (getSobel(v_texCoord + onePixel * vec2( 1,  0)) > thresh) neighbors++;
    if (getSobel(v_texCoord + onePixel * vec2(-1,  1)) > thresh) neighbors++;
    if (getSobel(v_texCoord + onePixel * vec2( 0,  1)) > thresh) neighbors++;
    if (getSobel(v_texCoord + onePixel * vec2( 1,  1)) > thresh) neighbors++;

    float edge = neighbors >= 2 ? 0.0 : 1.0;

    // Apply contrast
    if (u_contrast != 1.0) {
      edge = 0.5 + (edge - 0.5) * u_contrast;
    }

    gl_FragColor = vec4(edge, edge, edge, 1.0);
  }
`;

let gl = null;
let program = null;
let positionBuffer = null;
let texCoordBuffer = null;
let texture = null;
let currentCanvas = null;

function initGL(canvas) {
  if (currentCanvas === canvas && gl) return true;

  gl = canvas.getContext('webgl', {
    preserveDrawingBuffer: true,
    antialias: false
  });

  if (!gl) return false;
  currentCanvas = canvas;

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

let lastImage = null;

// Render edges directly from Image element - no getImageData() needed
export function renderEdgesWebGL(canvas, image, threshold, contrast, panOffset, zoom, imageDimensions) {
  if (!initGL(canvas)) return false;

  const { width, height } = canvas;
  gl.viewport(0, 0, width, height);

  // Clear to dark background
  gl.clearColor(0.1, 0.1, 0.1, 1.0);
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
