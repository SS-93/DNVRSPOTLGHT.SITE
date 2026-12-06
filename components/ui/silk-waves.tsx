"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { cn } from "@/lib/utils";

// Denver Spotlight Brand Palette (matches --ds-primary: #d50ae7 and --ds-hero-gradient: linear-gradient(135deg, #9b00ff 0%, #d50ae7 50%, #ff4af2 100%))
export const SPOTLIGHT_SILK_COLORS = [
  "#0a0518", // deep midnight violet
  "#160829", // dark velvet indigo
  "#2c0847", // deep royal purple
  "#4d0d75", // electric violet
  "#7312a3", // neon orchid
  "#9b00ff", // spotlight electric purple (gradient start)
  "#d50ae7", // spotlight magenta (brand primary)
  "#ff4af2", // spotlight neon pink highlight (gradient end)
];

// Presets
export const SILK_WAVES_PRESETS = {
  spotlight: SPOTLIGHT_SILK_COLORS,
  original: [
    "#0d1326", "#162a52", "#401e7e", "#7c26aa",
    "#632ed5", "#5237ff", "#8250ff", "#69a0ff"
  ],
  monochrome: [
    "#000000", "#1a1a1a", "#333333", "#4d4d4d",
    "#666666", "#808080", "#999999", "#b3b3b3"
  ],
  lava: [
    "#2c003e", "#51004a", "#78004c", "#9f0048",
    "#c5003c", "#e82626", "#ff6b00", "#ffaa00"
  ],
  spectre: [
    "#120018", "#210046", "#230074", "#0328a1",
    "#0053ce", "#0080fb", "#28adff", "#95dbff"
  ],
  ember: [
    "#1a0a00", "#3d1c0a", "#5c2a0e", "#7a3b1a",
    "#9e4a1e", "#c45e2a", "#e07840", "#ff9560"
  ],
  mint: [
    "#0a1a14", "#0d2818", "#1a4d3a", "#2d7359",
    "#40997a", "#5cbf9c", "#85d4b7", "#b0e9d4"
  ],
  candy: [
    "#1a0a1a", "#3d1a3d", "#6b2d6b", "#994099",
    "#cc66cc", "#e699e6", "#f2b8f2", "#ffd6ff"
  ],
  twilight: [
    "#0d1b2a", "#1b263b", "#2d3a5c", "#415a77",
    "#778da9", "#a0b4c8", "#c8d4e3", "#e0e8f0"
  ],
  golden: [
    "#1a1200", "#332600", "#4d3a00", "#7a5c00",
    "#a67c00", "#d4a000", "#ffc61a", "#ffe066"
  ],
  coral: [
    "#1a0d0a", "#3d1a14", "#662920", "#8c3d30",
    "#b35545", "#d97165", "#f09088", "#ffb4ad"
  ],
};

export interface SilkWavesProps {
  /** Animation speed multiplier */
  speed?: number;
  /** Zoom level of the wave pattern */
  scale?: number;
  /** Controls wave amplitude/swirl */
  distortion?: number;
  /** Controls phase shift/rotation */
  curve?: number;
  /** Controls alpha contrast/sharpness */
  contrast?: number;
  /** Array of 8 hex colors for the gradient */
  colors?: string[];
  /** Rotation of the pattern in degrees */
  rotation?: number;
  /** Horizontal offset/pan of the pattern */
  offsetX?: number;
  /** Vertical offset/pan of the pattern */
  offsetY?: number;
  /** Overall brightness multiplier */
  brightness?: number;
  /** Overall opacity (0-1). Defaults to 0.45 (faint 45%) */
  opacity?: number;
  /** Wave complexity (affects iteration count, 0.5-2) */
  complexity?: number;
  /** Wave stripe frequency */
  frequency?: number;
  /** Additional CSS classes */
  className?: string;
  /** Inline styles */
  style?: React.CSSProperties;
}

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = `
  uniform float uTime;
  uniform vec2 uResolution;
  uniform float uSpeed;
  uniform float uScale;
  uniform float uDistortion;
  uniform float uCurve;
  uniform float uContrast;
  uniform float uRotation;
  uniform float uOffsetX;
  uniform float uOffsetY;
  uniform float uBrightness;
  uniform float uOpacity;
  uniform float uComplexity;
  uniform float uFrequency;
  uniform vec3 uC1;
  uniform vec3 uC2;
  uniform vec3 uC3;
  uniform vec3 uC4;
  uniform vec3 uC5;
  uniform vec3 uC6;
  uniform vec3 uC7;
  uniform vec3 uC8;

  varying vec2 vUv;

  vec2 rotate2D(vec2 p, float angle) {
    float s = sin(angle);
    float c = cos(angle);
    return vec2(p.x * c - p.y * s, p.x * s + p.y * c);
  }

  void main() {
    vec2 pos = vUv * uScale;
    float aspect = uResolution.x / uResolution.y;
    pos.x *= aspect;

    pos.x += uOffsetX;
    pos.y += uOffsetY;

    vec2 center = vec2(aspect * 0.5 * uScale, 0.5 * uScale);
    pos = rotate2D(pos - center, uRotation) + center;

    float iterations = 10.0 + uComplexity * 10.0;

    for (float i = 1.0; i < 30.0; i++) {
        if (i > iterations) break;
        float timeOffset = uTime * uSpeed * 0.1 * i;
        float amp = 0.8 * uDistortion;
        float shift = 0.3 * uCurve;

        pos.x += amp / i * sin(i * pos.y + timeOffset + shift * i) + 1.6;
        pos.y += (amp * 2.0) / i * sin(pos.x + timeOffset + shift * i + 1.6) - 0.8;
    }

    float wave = cos((pos.x + pos.y) * uFrequency) * 0.5 + 0.5;

    vec3 finalColor = vec3(0.0);

    if (wave < 0.15) {
        finalColor = mix(uC1, uC2, wave * 6.667);
    } else if (wave < 0.35) {
        finalColor = mix(uC2, uC3, (wave - 0.15) * 5.0);
    } else if (wave < 0.55) {
        finalColor = mix(uC3, uC4, (wave - 0.35) * 5.0);
    } else if (wave < 0.7) {
        finalColor = mix(uC4, uC5, (wave - 0.55) * 6.667);
    } else if (wave < 0.82) {
        finalColor = mix(uC5, uC6, (wave - 0.7) * 8.333);
    } else if (wave < 0.92) {
        finalColor = mix(uC6, uC7, (wave - 0.82) * 10.0);
    } else {
        finalColor = mix(uC7, uC8, (wave - 0.92) * 12.5);
    }

    finalColor *= uBrightness;

    float alpha = smoothstep(0.01, 1.0, pow(wave, 2.5 * uContrast)) * uOpacity;
    gl_FragColor = vec4(finalColor, alpha);
  }
`;

const SilkWaves: React.FC<SilkWavesProps> = ({
  speed = 1,
  scale = 2,
  distortion = 1,
  curve = 1,
  contrast = 1,
  colors = SPOTLIGHT_SILK_COLORS,
  rotation = 0,
  offsetX = 0,
  offsetY = 0,
  brightness = 1,
  opacity = 0.45,
  complexity = 1,
  frequency = 1,
  className,
  style,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const materialRef = useRef<THREE.ShaderMaterial | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  const palette = colors && colors.length >= 8 ? colors : SPOTLIGHT_SILK_COLORS;

  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    const width = container.clientWidth > 0 ? container.clientWidth : 300;
    const height = container.clientHeight > 0 ? container.clientHeight : 300;

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    renderer.setClearColor(0x000000, 0);
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(typeof window !== "undefined" ? window.devicePixelRatio : 1, 2));
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uResolution: { value: new THREE.Vector2(width, height) },
        uSpeed: { value: speed },
        uScale: { value: scale },
        uDistortion: { value: distortion },
        uCurve: { value: curve },
        uContrast: { value: contrast },
        uRotation: { value: (rotation * Math.PI) / 180 },
        uOffsetX: { value: offsetX },
        uOffsetY: { value: offsetY },
        uBrightness: { value: brightness },
        uOpacity: { value: opacity },
        uComplexity: { value: complexity },
        uFrequency: { value: frequency },
        uC1: { value: new THREE.Color(palette[0]) },
        uC2: { value: new THREE.Color(palette[1]) },
        uC3: { value: new THREE.Color(palette[2]) },
        uC4: { value: new THREE.Color(palette[3]) },
        uC5: { value: new THREE.Color(palette[4]) },
        uC6: { value: new THREE.Color(palette[5]) },
        uC7: { value: new THREE.Color(palette[6]) },
        uC8: { value: new THREE.Color(palette[7]) },
      },
      vertexShader,
      fragmentShader,
      transparent: true,
    });
    materialRef.current = material;

    const geometry = new THREE.PlaneGeometry(2, 2);
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const clock = new THREE.Clock();
    const animate = () => {
      const elapsedTime = clock.getElapsedTime();
      material.uniforms.uTime.value = elapsedTime;

      renderer.render(scene, camera);
      animationFrameRef.current = requestAnimationFrame(animate);
    };
    animate();

    const handleResize = () => {
      if (!containerRef.current || !rendererRef.current || !materialRef.current) return;
      const newWidth = containerRef.current.clientWidth;
      const newHeight = containerRef.current.clientHeight;
      if (newWidth <= 0 || newHeight <= 0) return;

      rendererRef.current.setSize(newWidth, newHeight);
      materialRef.current.uniforms.uResolution.value.set(newWidth, newHeight);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      resizeObserver.disconnect();

      renderer.dispose();
      renderer.forceContextLoss();
      geometry.dispose();
      material.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    if (materialRef.current) {
      materialRef.current.uniforms.uSpeed.value = speed;
      materialRef.current.uniforms.uScale.value = scale;
      materialRef.current.uniforms.uDistortion.value = distortion;
      materialRef.current.uniforms.uCurve.value = curve;
      materialRef.current.uniforms.uContrast.value = contrast;
      materialRef.current.uniforms.uRotation.value = (rotation * Math.PI) / 180;
      materialRef.current.uniforms.uOffsetX.value = offsetX;
      materialRef.current.uniforms.uOffsetY.value = offsetY;
      materialRef.current.uniforms.uBrightness.value = brightness;
      materialRef.current.uniforms.uOpacity.value = opacity;
      materialRef.current.uniforms.uComplexity.value = complexity;
      materialRef.current.uniforms.uFrequency.value = frequency;
      materialRef.current.uniforms.uC1.value.set(palette[0]);
      materialRef.current.uniforms.uC2.value.set(palette[1]);
      materialRef.current.uniforms.uC3.value.set(palette[2]);
      materialRef.current.uniforms.uC4.value.set(palette[3]);
      materialRef.current.uniforms.uC5.value.set(palette[4]);
      materialRef.current.uniforms.uC6.value.set(palette[5]);
      materialRef.current.uniforms.uC7.value.set(palette[6]);
      materialRef.current.uniforms.uC8.value.set(palette[7]);
    }
  }, [
    speed,
    scale,
    distortion,
    curve,
    contrast,
    rotation,
    offsetX,
    offsetY,
    brightness,
    opacity,
    complexity,
    frequency,
    palette,
  ]);

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative w-full h-full overflow-hidden bg-transparent",
        className,
      )}
      style={{ minHeight: "inherit", ...style }}
    />
  );
};

export default SilkWaves;
