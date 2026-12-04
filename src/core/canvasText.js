import * as THREE from 'three';

export const DEFAULT_VERTEX_SHADER = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const DEFAULT_FRAGMENT_SHADER = /* glsl */ `
uniform sampler2D uMap;
uniform float uTime;
uniform float uOpacity;
uniform float uProgress;

varying vec2 vUv;

void main() {
  vec4 tex = texture2D(uMap, vUv);
  float alpha = tex.a * uOpacity;
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(tex.rgb, alpha);
  #include <colorspace_fragment>
}
`;

function extractFontSizePx(font) {
  const match = /(\d+(?:\.\d+)?)px/i.exec(font);
  return match ? parseFloat(match[1]) : 64;
}

function wrapParagraphs(ctx, rawText, maxWidth) {
  const paragraphs = String(rawText ?? '').split('\n');
  const lines = [];

  for (const para of paragraphs) {
    if (para === '') {
      lines.push('');
      continue;
    }
    const words = para.split(/\s+/);
    let currentLine = '';

    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth || !currentLine) {
        currentLine = candidate;
      } else {
        lines.push(currentLine);
        currentLine = word;
      }
    }
    if (currentLine) {
      lines.push(currentLine);
    }
  }

  return lines.length > 0 ? lines : [''];
}

/**
 * Creates a shader-ready 3D text plane backed by an offscreen CanvasTexture.
 */
export function createTextPlane(options = {}) {
  const {
    text = '',
    font = '700 84px system-ui, -apple-system, sans-serif',
    color = '#ffffff',
    align = 'center',
    anchorX = align,
    anchorY = 'center',
    lineHeight = 1.2,
    padding = 40,
    maxWidth = 1024,
    resolution = 2,
    stroke = null,
    background = null,
    pixelsPerUnit = 250,
    worldWidth = null,
    opacity = 1,
    vertexShader = DEFAULT_VERTEX_SHADER,
    fragmentShader = DEFAULT_FRAGMENT_SHADER,
    uniforms = {},
    transparent = true,
    depthWrite = false,
    alwaysOnTop = true,
    depthTest = undefined,
    renderOrder = 999,
    side = THREE.DoubleSide,
  } = options;

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 4;

  const geometry = new THREE.PlaneGeometry(1, 1);

  let anchorOffsetX = 0;
  if (anchorX === 'left' || anchorX === 'start') anchorOffsetX = 0.5;
  else if (anchorX === 'right' || anchorX === 'end') anchorOffsetX = -0.5;

  let anchorOffsetY = 0;
  if (anchorY === 'top') anchorOffsetY = -0.5;
  else if (anchorY === 'bottom') anchorOffsetY = 0.5;

  if (anchorOffsetX !== 0 || anchorOffsetY !== 0) {
    geometry.translate(anchorOffsetX, anchorOffsetY, 0);
  }
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      uMap: { value: texture },
      uTime: { value: 0 },
      uOpacity: { value: opacity },
      uProgress: { value: 0 },
      ...uniforms,
    },
    transparent,
    depthWrite,
    depthTest: depthTest ?? !alwaysOnTop,
    side,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = alwaysOnTop ? renderOrder : 0;

  let currentText = text;

  function updateText(nextText) {
    currentText = nextText;
    ctx.font = font;
    const fontSize = extractFontSizePx(font);
    const linePx = fontSize * lineHeight;
    const lines = wrapParagraphs(ctx, nextText, maxWidth);

    let maxMeasuredWidth = 0;
    for (const line of lines) {
      maxMeasuredWidth = Math.max(maxMeasuredWidth, ctx.measureText(line).width);
    }

    const strokePad = stroke?.width ? stroke.width : 0;
    const logicalWidth = Math.max(2, Math.ceil(maxMeasuredWidth + padding * 2 + strokePad * 2));
    const logicalHeight = Math.max(
      2,
      Math.ceil(lines.length * linePx + padding * 2 + strokePad * 2)
    );

    canvas.width = Math.ceil(logicalWidth * resolution);
    canvas.height = Math.ceil(logicalHeight * resolution);

    ctx.setTransform(resolution, 0, 0, resolution, 0, 0);
    ctx.clearRect(0, 0, logicalWidth, logicalHeight);

    if (background) {
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, logicalWidth, logicalHeight);
    }

    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';

    let xPos = logicalWidth / 2;
    if (align === 'left') xPos = padding + strokePad;
    else if (align === 'right') xPos = logicalWidth - padding - strokePad;

    const firstLineY = padding + strokePad + linePx / 2;

    lines.forEach((line, i) => {
      const yPos = firstLineY + i * linePx;
      if (stroke) {
        ctx.strokeStyle = stroke.color || '#000000';
        ctx.lineWidth = stroke.width ?? 4;
        ctx.lineJoin = 'round';
        ctx.strokeText(line, xPos, yPos);
      }
      ctx.fillText(line, xPos, yPos);
    });

    texture.needsUpdate = true;
    if (worldWidth != null) {
      mesh.scale.set(worldWidth, worldWidth * (logicalHeight / logicalWidth), 1);
    } else {
      mesh.scale.set(logicalWidth / pixelsPerUnit, logicalHeight / pixelsPerUnit, 1);
    }
  }

  function redraw() {
    updateText(currentText);
  }

  function dispose() {
    geometry.dispose();
    material.dispose();
    texture.dispose();
  }

  updateText(text);

  if (typeof document !== 'undefined' && document.fonts?.load) {
    document.fonts
      .load(font)
      .then((loadedFaces) => {
        if (loadedFaces.length > 0) redraw();
      })
      .catch(() => {});
  }

  return {
    mesh,
    texture,
    material,
    uniforms: material.uniforms,
    canvas,
    font,
    get currentText() {
      return currentText;
    },
    updateText,
    redraw,
    dispose,
  };
}
