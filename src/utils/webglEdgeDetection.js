// WebGL-based edge detection - runs on GPU, instant for any image size

const vertexShaderSource = `
  attribute vec2 a_position;
  attribute vec2 a_texCoord;
  varying vec2 v_texCoord;
  void main() {
    gl_Position = vec4(a_position, 0, 1);
    v_texCoord = a_texCoord;
  }
`;

const fragmentShaderSource = `
  precision mediump float;
  uniform sampler2D u_image;
  uniform vec2 u_textureSize;
  uniform float u_threshold;
  varying vec2 v_texCoord;

  void main() {
    vec2 onePixel = vec2(1.0, 1.0) / u_textureSize;

    // Get grayscale values for Sobel
    float tl = dot(texture2D(u_image, v_texCoord + onePixel * vec2(-1, -1)).rgb, vec3(0.299, 0.587, 0.114));
    float t  = dot(texture2D(u_image, v_texCoord + onePixel * vec2( 0, -1)).rgb, vec3(0.299, 0.587, 0.114));
    float tr = dot(texture2D(u_image, v_texCoord + onePixel * vec2( 1, -1)).rgb, vec3(0.299, 0.587, 0.114));
    float l  = dot(texture2D(u_image, v_texCoord + onePixel * vec2(-1,  0)).rgb, vec3(0.299, 0.587, 0.114));
    float r  = dot(texture2D(u_image, v_texCoord + onePixel * vec2( 1,  0)).rgb, vec3(0.299, 0.587, 0.114));
    float bl = dot(texture2D(u_image, v_texCoord + onePixel * vec2(-1,  1)).rgb, vec3(0.299, 0.587, 0.114));
    float b  = dot(texture2D(u_image, v_texCoord + onePixel * vec2( 0,  1)).rgb, vec3(0.299, 0.587, 0.114));
    float br = dot(texture2D(u_image, v_texCoord + onePixel * vec2( 1,  1)).rgb, vec3(0.299, 0.587, 0.114));

    // Sobel operator
    float gx = -tl + tr - 2.0*l + 2.0*r - bl + br;
    float gy = -tl - 2.0*t - tr + bl + 2.0*b + br;
    float mag = sqrt(gx*gx + gy*gy);

    // Threshold (inverted: 0 = show all edges, 100 = show only strongest)
    float thresh = u_threshold / 255.0;
    float edge = mag > thresh ? 1.0 : 0.0;

    // Black edges on transparent background
    gl_FragColor = vec4(0.0, 0.0, 0.0, edge);
  }
`;

let glCanvas = null;
let gl = null;
let program = null;
let texture = null;

function initWebGL() {
  if (gl) return true;

  glCanvas = document.createElement('canvas');
  gl = glCanvas.getContext('webgl');
  if (!gl) {
    console.error('WebGL not supported');
    return false;
  }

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

  // Create program
  program = gl.createProgram();
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error('Program link error:', gl.getProgramInfoLog(program));
    return false;
  }
  gl.useProgram(program);

  // Set up geometry (full-screen quad)
  const positionBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
    -1, -1, 1, -1, -1, 1,
    -1, 1, 1, -1, 1, 1
  ]), gl.STATIC_DRAW);

  const positionLocation = gl.getAttribLocation(program, 'a_position');
  gl.enableVertexAttribArray(positionLocation);
  gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

  const texCoordBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, texCoordBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
    0, 1, 1, 1, 0, 0,
    0, 0, 1, 1, 1, 0
  ]), gl.STATIC_DRAW);

  const texCoordLocation = gl.getAttribLocation(program, 'a_texCoord');
  gl.enableVertexAttribArray(texCoordLocation);
  gl.vertexAttribPointer(texCoordLocation, 2, gl.FLOAT, false, 0, 0);

  // Create texture
  texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  return true;
}

export function detectEdgesWebGL(imageData, threshold) {
  if (!initWebGL()) {
    return null; // WebGL not supported
  }

  const { width, height } = imageData;

  // Safety limit - don't process images larger than 4K
  const maxPixels = 4096 * 4096;
  if (width * height > maxPixels) {
    console.warn('Image too large for WebGL edge detection');
    return null;
  }

  // Resize canvas
  glCanvas.width = width;
  glCanvas.height = height;
  gl.viewport(0, 0, width, height);

  // Upload image to texture - need to use the data array for ImageData
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, imageData.data);

  // Set uniforms
  gl.uniform2f(gl.getUniformLocation(program, 'u_textureSize'), width, height);
  gl.uniform1f(gl.getUniformLocation(program, 'u_threshold'), threshold);

  // Render
  gl.drawArrays(gl.TRIANGLES, 0, 6);

  // Read back result directly into ImageData to minimize allocations
  const imageDataResult = new ImageData(width, height);
  gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, imageDataResult.data);

  // Flip vertically in-place (WebGL has inverted Y)
  const data = imageDataResult.data;
  const rowSize = width * 4;
  const temp = new Uint8ClampedArray(rowSize);
  for (let y = 0; y < height / 2; y++) {
    const topRow = y * rowSize;
    const bottomRow = (height - 1 - y) * rowSize;
    // Swap rows
    temp.set(data.subarray(topRow, topRow + rowSize));
    data.copyWithin(topRow, bottomRow, bottomRow + rowSize);
    data.set(temp, bottomRow);
  }

  return imageDataResult;
}

// Cleanup WebGL resources when done
export function cleanupWebGL() {
  if (gl && texture) {
    gl.deleteTexture(texture);
    texture = null;
  }
  if (gl && program) {
    gl.deleteProgram(program);
    program = null;
  }
  gl = null;
  glCanvas = null;
}

export function isWebGLSupported() {
  const canvas = document.createElement('canvas');
  return !!canvas.getContext('webgl');
}
