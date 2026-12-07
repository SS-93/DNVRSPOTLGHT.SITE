"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";

/**
 * Interactive 3D WebGL2 Sphere / Globe for the Denver Spotlight Hall of Fame.
 *
 * Cloned from the Desktop/93 InfiniteGridMenu prototype, upgraded with:
 * - Zero external math deps (self-contained Float32Array vec2/vec3/quat/mat4)
 * - Proper rAF & pointer/resize cleanup on unmount
 * - Resilient texture atlas loading (fallback tile on broken/CORS image)
 * - Cosmic Editorial Noir purple accents (#D50AE7 / #a855f7 / #d8b4fe)
 */

export interface GlobeMenuItem {
  id: string;
  image: string;
  title: string;
  description: string;
  year?: number;
}

export interface HallOfFameGlobeProps {
  items: GlobeMenuItem[];
  scale?: number;
  onItemAction?: (item: GlobeMenuItem) => void;
}

// ─── Minimal Float32Array Vector / Quat / Matrix Math (gl-matrix compatible) ──

type V2 = Float32Array;
type V3 = Float32Array;
type Q4 = Float32Array;
type M4 = Float32Array;

const v2Create = (): V2 => new Float32Array(2);
const v2Set = (out: V2, x: number, y: number): V2 => { out[0] = x; out[1] = y; return out; };
const v2Copy = (out: V2, a: V2): V2 => { out[0] = a[0]!; out[1] = a[1]!; return out; };
const v2Sub = (out: V2, a: V2, b: V2): V2 => { out[0] = a[0]! - b[0]!; out[1] = a[1]! - b[1]!; return out; };
const v2Add = (out: V2, a: V2, b: V2): V2 => { out[0] = a[0]! + b[0]!; out[1] = a[1]! + b[1]!; return out; };
const v2Scale = (out: V2, a: V2, s: number): V2 => { out[0] = a[0]! * s; out[1] = a[1]! * s; return out; };
const v2SqrLen = (a: V2): number => a[0]! * a[0]! + a[1]! * a[1]!;

const v3Create = (): V3 => new Float32Array(3);
const v3FromValues = (x: number, y: number, z: number): V3 => new Float32Array([x, y, z]);
const v3Scale = (out: V3, a: V3, s: number): V3 => { out[0] = a[0]! * s; out[1] = a[1]! * s; out[2] = a[2]! * s; return out; };
const v3Negate = (out: V3, a: V3): V3 => { out[0] = -a[0]!; out[1] = -a[1]!; out[2] = -a[2]!; return out; };
const v3Dot = (a: V3, b: V3): number => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
const v3SqrDist = (a: V3, b: V3): number => {
  const dx = b[0]! - a[0]!, dy = b[1]! - a[1]!, dz = b[2]! - a[2]!;
  return dx * dx + dy * dy + dz * dz;
};
const v3Normalize = (out: V3, a: V3): V3 => {
  const l = Math.hypot(a[0]!, a[1]!, a[2]!);
  if (l > 0) { out[0] = a[0]! / l; out[1] = a[1]! / l; out[2] = a[2]! / l; }
  else { out[0] = 0; out[1] = 0; out[2] = 0; }
  return out;
};
const v3Cross = (out: V3, a: V3, b: V3): V3 => {
  const ax = a[0]!, ay = a[1]!, az = a[2]!;
  const bx = b[0]!, by = b[1]!, bz = b[2]!;
  out[0] = ay * bz - az * by;
  out[1] = az * bx - ax * bz;
  out[2] = ax * by - ay * bx;
  return out;
};
const v3TransformQuat = (out: V3, a: V3, q: Q4): V3 => {
  const qx = q[0]!, qy = q[1]!, qz = q[2]!, qw = q[3]!;
  const x = a[0]!, y = a[1]!, z = a[2]!;
  let uvx = qy * z - qz * y;
  let uvy = qz * x - qx * z;
  let uvz = qx * y - qy * x;
  let uuvx = qy * uvz - qz * uvy;
  let uuvy = qz * uvx - qx * uvz;
  let uuvz = qx * uvy - qy * uvx;
  const w2 = qw * 2;
  uvx *= w2; uvy *= w2; uvz *= w2;
  uuvx *= 2; uuvy *= 2; uuvz *= 2;
  out[0] = x + uvx + uuvx;
  out[1] = y + uvy + uuvy;
  out[2] = z + uvz + uuvz;
  return out;
};

const qCreate = (): Q4 => new Float32Array([0, 0, 0, 1]);
const qNormalize = (out: Q4, a: Q4): Q4 => {
  const l = Math.hypot(a[0]!, a[1]!, a[2]!, a[3]!);
  if (l > 0) { out[0] = a[0]! / l; out[1] = a[1]! / l; out[2] = a[2]! / l; out[3] = a[3]! / l; }
  return out;
};
const qConjugate = (out: Q4, a: Q4): Q4 => {
  out[0] = -a[0]!; out[1] = -a[1]!; out[2] = -a[2]!; out[3] = a[3]!;
  return out;
};
const qMultiply = (out: Q4, a: Q4, b: Q4): Q4 => {
  const ax = a[0]!, ay = a[1]!, az = a[2]!, aw = a[3]!;
  const bx = b[0]!, by = b[1]!, bz = b[2]!, bw = b[3]!;
  out[0] = ax * bw + aw * bx + ay * bz - az * by;
  out[1] = ay * bw + aw * by + az * bx - ax * bz;
  out[2] = az * bw + aw * bz + ax * by - ay * bx;
  out[3] = aw * bw - ax * bx - ay * by - az * bz;
  return out;
};
const qSetAxisAngle = (out: Q4, axis: V3, rad: number): Q4 => {
  const half = rad * 0.5;
  const s = Math.sin(half);
  out[0] = s * axis[0]!;
  out[1] = s * axis[1]!;
  out[2] = s * axis[2]!;
  out[3] = Math.cos(half);
  return out;
};
const qSlerp = (out: Q4, a: Q4, b: Q4, t: number): Q4 => {
  const ax = a[0]!, ay = a[1]!, az = a[2]!, aw = a[3]!;
  let bx = b[0]!, by = b[1]!, bz = b[2]!, bw = b[3]!;
  let cosom = ax * bx + ay * by + az * bz + aw * bw;
  if (cosom < 0) { cosom = -cosom; bx = -bx; by = -by; bz = -bz; bw = -bw; }
  let scale0: number, scale1: number;
  if (1 - cosom > 0.000001) {
    const omega = Math.acos(Math.min(1, Math.max(-1, cosom)));
    const sinom = Math.sin(omega);
    scale0 = Math.sin((1 - t) * omega) / sinom;
    scale1 = Math.sin(t * omega) / sinom;
  } else {
    scale0 = 1 - t;
    scale1 = t;
  }
  out[0] = scale0 * ax + scale1 * bx;
  out[1] = scale0 * ay + scale1 * by;
  out[2] = scale0 * az + scale1 * bz;
  out[3] = scale0 * aw + scale1 * bw;
  return out;
};

const m4Create = (): M4 => {
  const out = new Float32Array(16);
  out[0] = 1; out[5] = 1; out[10] = 1; out[15] = 1;
  return out;
};
const m4Identity = (out: M4): M4 => {
  out.fill(0);
  out[0] = 1; out[5] = 1; out[10] = 1; out[15] = 1;
  return out;
};
const m4Copy = (out: M4, a: M4): M4 => { out.set(a); return out; };
const m4FromTranslation = (out: M4, v: ArrayLike<number>): M4 => {
  m4Identity(out);
  out[12] = v[0]!; out[13] = v[1]!; out[14] = v[2]!;
  return out;
};
const m4FromScaling = (out: M4, v: ArrayLike<number>): M4 => {
  out.fill(0);
  out[0] = v[0]!; out[5] = v[1]!; out[10] = v[2]!; out[15] = 1;
  return out;
};
const m4Multiply = (out: M4, a: M4, b: M4): M4 => {
  const a00 = a[0]!, a01 = a[1]!, a02 = a[2]!, a03 = a[3]!;
  const a10 = a[4]!, a11 = a[5]!, a12 = a[6]!, a13 = a[7]!;
  const a20 = a[8]!, a21 = a[9]!, a22 = a[10]!, a23 = a[11]!;
  const a30 = a[12]!, a31 = a[13]!, a32 = a[14]!, a33 = a[15]!;
  let b0 = b[0]!, b1 = b[1]!, b2 = b[2]!, b3 = b[3]!;
  out[0] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
  out[1] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
  out[2] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
  out[3] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
  b0 = b[4]!; b1 = b[5]!; b2 = b[6]!; b3 = b[7]!;
  out[4] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
  out[5] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
  out[6] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
  out[7] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
  b0 = b[8]!; b1 = b[9]!; b2 = b[10]!; b3 = b[11]!;
  out[8] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
  out[9] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
  out[10] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
  out[11] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
  b0 = b[12]!; b1 = b[13]!; b2 = b[14]!; b3 = b[15]!;
  out[12] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
  out[13] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
  out[14] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
  out[15] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
  return out;
};
const m4TargetTo = (out: M4, eye: ArrayLike<number>, target: ArrayLike<number>, up: ArrayLike<number>): M4 => {
  const eyex = eye[0]!, eyey = eye[1]!, eyez = eye[2]!;
  const upx = up[0]!, upy = up[1]!, upz = up[2]!;
  let z0 = eyex - target[0]!, z1 = eyey - target[1]!, z2 = eyez - target[2]!;
  let len = z0 * z0 + z1 * z1 + z2 * z2;
  if (len > 0) { len = 1 / Math.sqrt(len); z0 *= len; z1 *= len; z2 *= len; }
  let x0 = upy * z2 - upz * z1;
  let x1 = upz * z0 - upx * z2;
  let x2 = upx * z1 - upy * z0;
  len = x0 * x0 + x1 * x1 + x2 * x2;
  if (len > 0) { len = 1 / Math.sqrt(len); x0 *= len; x1 *= len; x2 *= len; }
  out[0] = x0; out[1] = x1; out[2] = x2; out[3] = 0;
  out[4] = z1 * x2 - z2 * x1; out[5] = z2 * x0 - z0 * x2; out[6] = z0 * x1 - z1 * x0; out[7] = 0;
  out[8] = z0; out[9] = z1; out[10] = z2; out[11] = 0;
  out[12] = eyex; out[13] = eyey; out[14] = eyez; out[15] = 1;
  return out;
};
const m4Perspective = (out: M4, fovy: number, aspect: number, near: number, far: number): M4 => {
  const f = 1 / Math.tan(fovy / 2);
  const nf = 1 / (near - far);
  out.fill(0);
  out[0] = f / aspect;
  out[5] = f;
  out[10] = (far + near) * nf;
  out[11] = -1;
  out[14] = 2 * far * near * nf;
  return out;
};
const m4Invert = (out: M4, a: M4): M4 => {
  const a00 = a[0]!, a01 = a[1]!, a02 = a[2]!, a03 = a[3]!;
  const a10 = a[4]!, a11 = a[5]!, a12 = a[6]!, a13 = a[7]!;
  const a20 = a[8]!, a21 = a[9]!, a22 = a[10]!, a23 = a[11]!;
  const a30 = a[12]!, a31 = a[13]!, a32 = a[14]!, a33 = a[15]!;
  const b00 = a00 * a11 - a01 * a10;
  const b01 = a00 * a12 - a02 * a10;
  const b02 = a00 * a13 - a03 * a10;
  const b03 = a01 * a12 - a02 * a11;
  const b04 = a01 * a13 - a03 * a11;
  const b05 = a02 * a13 - a03 * a12;
  const b06 = a20 * a31 - a21 * a30;
  const b07 = a20 * a32 - a22 * a30;
  const b08 = a20 * a33 - a23 * a30;
  const b09 = a21 * a32 - a22 * a31;
  const b10 = a21 * a33 - a23 * a31;
  const b11 = a22 * a33 - a23 * a32;
  let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
  if (!det) return out;
  det = 1 / det;
  out[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det;
  out[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det;
  out[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det;
  out[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
  out[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det;
  out[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det;
  out[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det;
  out[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
  out[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det;
  out[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det;
  out[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det;
  out[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
  out[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det;
  out[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det;
  out[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det;
  out[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;
  return out;
};

// ─── WebGL2 Shaders ──────────────────────────────────────────────────────────

const discVertShaderSource = `#version 300 es
uniform mat4 uWorldMatrix;
uniform mat4 uViewMatrix;
uniform mat4 uProjectionMatrix;
uniform vec3 uCameraPosition;
uniform vec4 uRotationAxisVelocity;
in vec3 aModelPosition;
in vec3 aModelNormal;
in vec2 aModelUvs;
in mat4 aInstanceMatrix;
out vec2 vUvs;
out float vAlpha;
flat out int vInstanceId;
void main() {
  vec4 worldPosition = uWorldMatrix * aInstanceMatrix * vec4(aModelPosition, 1.);
  vec3 centerPos = (uWorldMatrix * aInstanceMatrix * vec4(0., 0., 0., 1.)).xyz;
  float radius = length(centerPos.xyz);
  if (gl_VertexID > 0) {
    vec3 rotationAxis = uRotationAxisVelocity.xyz;
    float rotationVelocity = min(.15, uRotationAxisVelocity.w * 15.);
    vec3 stretchDir = normalize(cross(centerPos, rotationAxis));
    vec3 relativeVertexPos = normalize(worldPosition.xyz - centerPos);
    float strength = dot(stretchDir, relativeVertexPos);
    float invAbsStrength = min(0., abs(strength) - 1.);
    strength = rotationVelocity * sign(strength) * abs(invAbsStrength * invAbsStrength * invAbsStrength + 1.);
    worldPosition.xyz += stretchDir * strength;
  }
  worldPosition.xyz = radius * normalize(worldPosition.xyz);
  gl_Position = uProjectionMatrix * uViewMatrix * worldPosition;
  vAlpha = smoothstep(0.5, 1., normalize(worldPosition.xyz).z) * .9 + .1;
  vUvs = aModelUvs;
  vInstanceId = gl_InstanceID;
}`;

const discFragShaderSource = `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform int uItemCount;
uniform int uAtlasSize;
out vec4 outColor;
in vec2 vUvs;
in float vAlpha;
flat in int vInstanceId;
void main() {
  int itemIndex = vInstanceId % uItemCount;
  int cellsPerRow = uAtlasSize;
  int cellX = itemIndex % cellsPerRow;
  int cellY = itemIndex / cellsPerRow;
  vec2 cellSize = vec2(1.0) / vec2(float(cellsPerRow));
  vec2 cellOffset = vec2(float(cellX), float(cellY)) * cellSize;
  ivec2 texSize = textureSize(uTex, 0);
  float imageAspect = float(texSize.x) / float(texSize.y);
  float containerAspect = 1.0;
  float scale = max(imageAspect / containerAspect, containerAspect / imageAspect);
  vec2 st = vec2(vUvs.x, 1.0 - vUvs.y);
  st = (st - 0.5) * scale + 0.5;
  st = clamp(st, 0.0, 1.0);
  st = st * cellSize + cellOffset;
  outColor = texture(uTex, st);
  outColor.a *= vAlpha;
}`;

// ─── Geometry Helpers ────────────────────────────────────────────────────────

class Face {
  constructor(public a: number, public b: number, public c: number) {}
}

class Vertex {
  public position: V3;
  public normal: V3;
  public uv: V2;
  constructor(x: number, y: number, z: number) {
    this.position = v3FromValues(x, y, z);
    this.normal = v3Create();
    this.uv = v2Create();
  }
}

class Geometry {
  public vertices: Vertex[] = [];
  public faces: Face[] = [];
  addVertex(...args: number[]): this {
    for (let i = 0; i < args.length; i += 3) {
      this.vertices.push(new Vertex(args[i]!, args[i + 1]!, args[i + 2]!));
    }
    return this;
  }
  addFace(...args: number[]): this {
    for (let i = 0; i < args.length; i += 3) {
      this.faces.push(new Face(args[i]!, args[i + 1]!, args[i + 2]!));
    }
    return this;
  }
  get lastVertex(): Vertex {
    return this.vertices[this.vertices.length - 1]!;
  }
  subdivide(divisions = 1): this {
    const cache: Record<string, number> = {};
    let f = this.faces;
    for (let d = 0; d < divisions; d++) {
      const nf = new Array<Face>(f.length * 4);
      f.forEach((face, ndx) => {
        const mAB = this.getMidPoint(face.a, face.b, cache);
        const mBC = this.getMidPoint(face.b, face.c, cache);
        const mCA = this.getMidPoint(face.c, face.a, cache);
        const i = ndx * 4;
        nf[i] = new Face(face.a, mAB, mCA);
        nf[i + 1] = new Face(face.b, mBC, mAB);
        nf[i + 2] = new Face(face.c, mCA, mBC);
        nf[i + 3] = new Face(mAB, mBC, mCA);
      });
      f = nf;
    }
    this.faces = f;
    return this;
  }
  spherize(r = 1): this {
    this.vertices.forEach((v) => {
      v3Normalize(v.normal, v.position);
      v3Scale(v.position, v.normal, r);
    });
    return this;
  }
  get data() {
    return {
      vertices: new Float32Array(this.vertices.flatMap((v) => Array.from(v.position))),
      indices: new Uint16Array(this.faces.flatMap((f) => [f.a, f.b, f.c])),
      normals: new Float32Array(this.vertices.flatMap((v) => Array.from(v.normal))),
      uvs: new Float32Array(this.vertices.flatMap((v) => Array.from(v.uv))),
    };
  }
  getMidPoint(a: number, b: number, cache: Record<string, number>): number {
    const key = a < b ? `${b}_${a}` : `${a}_${b}`;
    if (cache[key] !== undefined) return cache[key]!;
    const pa = this.vertices[a]!.position;
    const pb = this.vertices[b]!.position;
    const ndx = this.vertices.length;
    cache[key] = ndx;
    this.addVertex((pa[0]! + pb[0]!) * 0.5, (pa[1]! + pb[1]!) * 0.5, (pa[2]! + pb[2]!) * 0.5);
    return ndx;
  }
}

class IcosahedronGeometry extends Geometry {
  constructor() {
    super();
    const t = Math.sqrt(5) * 0.5 + 0.5;
    this.addVertex(
      -1, t, 0, 1, t, 0, -1, -t, 0, 1, -t, 0,
      0, -1, t, 0, 1, t, 0, -1, -t, 0, 1, -t,
      t, 0, -1, t, 0, 1, -t, 0, -1, -t, 0, 1,
    ).addFace(
      0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11,
      1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8,
      3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9,
      4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1,
    );
  }
}

class DiscGeometry extends Geometry {
  constructor(steps = 56, radius = 1) {
    super();
    const s = Math.max(4, steps);
    const alpha = (2 * Math.PI) / s;
    this.addVertex(0, 0, 0);
    this.lastVertex.uv[0] = 0.5;
    this.lastVertex.uv[1] = 0.5;
    for (let i = 0; i < s; i++) {
      const x = Math.cos(alpha * i);
      const y = Math.sin(alpha * i);
      this.addVertex(radius * x, radius * y, 0);
      this.lastVertex.uv[0] = x * 0.5 + 0.5;
      this.lastVertex.uv[1] = y * 0.5 + 0.5;
      if (i > 0) this.addFace(0, i, i + 1);
    }
    this.addFace(0, s, 1);
  }
}

// ─── WebGL Utilities ─────────────────────────────────────────────────────────

function createShader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader | null {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (gl.getShaderParameter(s, gl.COMPILE_STATUS)) return s;
  console.error("[HallOfFameGlobe] shader compile:", gl.getShaderInfoLog(s));
  gl.deleteShader(s);
  return null;
}

function createProgram(
  gl: WebGL2RenderingContext,
  srcs: [string, string],
  attribs: Record<string, number>,
): WebGLProgram | null {
  const p = gl.createProgram();
  if (!p) return null;
  [gl.VERTEX_SHADER, gl.FRAGMENT_SHADER].forEach((t, i) => {
    const s = createShader(gl, t, srcs[i]!);
    if (s) gl.attachShader(p, s);
  });
  Object.entries(attribs).forEach(([k, v]) => gl.bindAttribLocation(p, v, k));
  gl.linkProgram(p);
  if (gl.getProgramParameter(p, gl.LINK_STATUS)) return p;
  console.error("[HallOfFameGlobe] program link:", gl.getProgramInfoLog(p));
  gl.deleteProgram(p);
  return null;
}

function makeBuf(gl: WebGL2RenderingContext, data: ArrayBufferView, usage: number): WebGLBuffer {
  const b = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, data, usage);
  gl.bindBuffer(gl.ARRAY_BUFFER, null);
  return b;
}

function makeVAO(
  gl: WebGL2RenderingContext,
  pairs: Array<[WebGLBuffer, number, number]>,
  idx?: Uint16Array,
): WebGLVertexArrayObject | null {
  const va = gl.createVertexArray();
  if (!va) return null;
  gl.bindVertexArray(va);
  pairs.forEach(([buf, loc, n]) => {
    if (loc === -1) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0);
  });
  if (idx) {
    const ib = gl.createBuffer()!;
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  }
  gl.bindVertexArray(null);
  return va;
}

function resizeCanvas(c: HTMLCanvasElement): boolean {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const dw = Math.max(1, Math.round(c.clientWidth * dpr));
  const dh = Math.max(1, Math.round(c.clientHeight * dpr));
  if (c.width === dw && c.height === dh) return false;
  c.width = dw;
  c.height = dh;
  return true;
}

// ─── Arcball Control ─────────────────────────────────────────────────────────

class ArcballControl {
  isPointerDown = false;
  orientation = qCreate();
  pointerRotation = qCreate();
  rotationVelocity = 0;
  rotationAxis = v3FromValues(1, 0, 0);
  snapDirection = v3FromValues(0, 0, -1);
  snapTargetDirection: V3 | null = null;

  private pp = v2Create();
  private prevP = v2Create();
  private _rv = 0;
  private _cq = qCreate();
  private IQ = qCreate();
  private EPS = 0.1;

  private onDown: (e: PointerEvent) => void;
  private onUp: () => void;
  private onMove: (e: PointerEvent) => void;

  constructor(private canvas: HTMLCanvasElement, private cb?: (dt: number) => void) {
    this.onDown = (e: PointerEvent) => {
      v2Set(this.pp, e.clientX, e.clientY);
      v2Copy(this.prevP, this.pp);
      this.isPointerDown = true;
    };
    this.onUp = () => {
      this.isPointerDown = false;
    };
    this.onMove = (e: PointerEvent) => {
      if (this.isPointerDown) v2Set(this.pp, e.clientX, e.clientY);
    };

    canvas.addEventListener("pointerdown", this.onDown);
    canvas.addEventListener("pointerup", this.onUp);
    canvas.addEventListener("pointerleave", this.onUp);
    canvas.addEventListener("pointercancel", this.onUp);
    canvas.addEventListener("pointermove", this.onMove);
    canvas.style.touchAction = "none";
  }

  destroy() {
    this.canvas.removeEventListener("pointerdown", this.onDown);
    this.canvas.removeEventListener("pointerup", this.onUp);
    this.canvas.removeEventListener("pointerleave", this.onUp);
    this.canvas.removeEventListener("pointercancel", this.onUp);
    this.canvas.removeEventListener("pointermove", this.onMove);
  }

  update(dt: number, tfd = 16) {
    const ts = dt / tfd + 0.00001;
    let af = ts;
    const sr = qCreate();

    if (this.isPointerDown) {
      const INT = 0.3 * ts;
      const AA = 5 / ts;
      const mp = v2Sub(v2Create(), this.pp, this.prevP);
      v2Scale(mp, mp, INT);
      if (v2SqrLen(mp) > this.EPS) {
        v2Add(mp, this.prevP, mp);
        const p = this.proj(mp);
        const q = this.proj(this.prevP);
        const a = v3Normalize(v3Create(), p);
        const b = v3Normalize(v3Create(), q);
        v2Copy(this.prevP, mp);
        af *= AA;
        this.qfv(a, b, this.pointerRotation, af);
      } else {
        qSlerp(this.pointerRotation, this.pointerRotation, this.IQ, INT);
      }
    } else {
      qSlerp(this.pointerRotation, this.pointerRotation, this.IQ, 0.1 * ts);
      if (this.snapTargetDirection) {
        const a = this.snapTargetDirection;
        const b = this.snapDirection;
        const sq = v3SqrDist(a, b);
        const df = Math.max(0.1, 1 - sq * 10);
        af *= 0.2 * df;
        this.qfv(a, b, sr, af);
      }
    }

    const cq = qMultiply(qCreate(), sr, this.pointerRotation);
    this.orientation = qMultiply(qCreate(), cq, this.orientation);
    qNormalize(this.orientation, this.orientation);
    qSlerp(this._cq, this._cq, cq, 0.8 * ts);
    qNormalize(this._cq, this._cq);

    const rad = Math.acos(Math.min(1, Math.max(-1, this._cq[3]!))) * 2;
    const s = Math.sin(rad / 2);
    let rv = 0;
    if (s > 0.000001) {
      rv = rad / (2 * Math.PI);
      this.rotationAxis[0] = this._cq[0]! / s;
      this.rotationAxis[1] = this._cq[1]! / s;
      this.rotationAxis[2] = this._cq[2]! / s;
    }
    this._rv += (rv - this._rv) * 0.5 * ts;
    this.rotationVelocity = this._rv / ts;
    this.cb?.(dt);
  }

  private qfv(a: V3, b: V3, out: Q4, f = 1) {
    const ax = v3Normalize(v3Create(), v3Cross(v3Create(), a, b));
    const d = Math.max(-1, Math.min(1, v3Dot(a, b)));
    qSetAxisAngle(out, ax, Math.acos(d) * f);
  }

  private proj(p: V2): V3 {
    const r = 2;
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    const sc = Math.max(w, h) - 1;
    const x = (2 * p[0]! - w - 1) / sc;
    const y = (2 * p[1]! - h - 1) / sc;
    const xy = x * x + y * y;
    const rs = r * r;
    const z = xy <= rs / 2 ? Math.sqrt(rs - xy) : rs / Math.sqrt(xy);
    return v3FromValues(-x, y, z);
  }
}

// ─── WebGL2 InfiniteGridMenu Sphere ──────────────────────────────────────────

interface ShaderLocs {
  aModelPosition: number;
  aModelUvs: number;
  aInstanceMatrix: number;
  uWorldMatrix: WebGLUniformLocation | null;
  uViewMatrix: WebGLUniformLocation | null;
  uProjectionMatrix: WebGLUniformLocation | null;
  uCameraPosition: WebGLUniformLocation | null;
  uRotationAxisVelocity: WebGLUniformLocation | null;
  uTex: WebGLUniformLocation | null;
  uItemCount: WebGLUniformLocation | null;
  uAtlasSize: WebGLUniformLocation | null;
}

class InfiniteGridMenu {
  private gl: WebGL2RenderingContext | null = null;
  private prog: WebGLProgram | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private indexCount = 0;
  private wm = m4Create();
  private tex: WebGLTexture | null = null;
  private ctrl: ArcballControl | null = null;
  private locs: ShaderLocs | null = null;
  private instPos: V3[] = [];
  private DISC_COUNT = 0;
  private atlasSize = 1;
  private _time = 0;
  private _dt = 0;
  private movActive = false;
  private TFD = 1000 / 60;
  private SR = 2;
  private rafId = 0;
  private destroyed = false;
  private smoothRV = 0;
  private scaleFactor = 1;
  private instances: { matricesArray: Float32Array; matrices: Float32Array[]; buffer: WebGLBuffer | null } | null = null;

  private camera = {
    matrix: m4Create(),
    near: 0.1,
    far: 40,
    fov: Math.PI / 4,
    aspect: 1,
    position: v3FromValues(0, 0, 3),
    up: v3FromValues(0, 1, 0),
    view: m4Create(),
    projection: m4Create(),
  };

  constructor(
    private canvas: HTMLCanvasElement,
    private items: GlobeMenuItem[],
    private onActive: (i: number) => void,
    private onMove: (m: boolean) => void,
    scale = 1,
  ) {
    this.scaleFactor = scale;
    this.camera.position[2] = 3 * scale;
    this.init();
  }

  resize() {
    if (this.destroyed) return;
    resizeCanvas(this.canvas);
    if (this.gl) {
      this.gl.viewport(0, 0, this.gl.drawingBufferWidth, this.gl.drawingBufferHeight);
      this.updProj();
    }
  }

  start() {
    if (this.destroyed || !this.gl) return;
    const loop = (t: number) => {
      if (this.destroyed) return;
      this._dt = this._time ? Math.min(32, t - this._time) : 16;
      this._time = t;
      this.animate(this._dt);
      this.render();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.rafId);
    this.ctrl?.destroy();
    if (this.gl) {
      if (this.tex) this.gl.deleteTexture(this.tex);
      if (this.prog) this.gl.deleteProgram(this.prog);
    }
  }

  private init() {
    const gl = this.canvas.getContext("webgl2", { antialias: true, alpha: true });
    if (!gl) return;
    this.gl = gl;

    this.prog = createProgram(gl, [discVertShaderSource, discFragShaderSource], {
      aModelPosition: 0,
      aModelNormal: 1,
      aModelUvs: 2,
      aInstanceMatrix: 3,
    });
    if (!this.prog) return;

    this.locs = {
      aModelPosition: gl.getAttribLocation(this.prog, "aModelPosition"),
      aModelUvs: gl.getAttribLocation(this.prog, "aModelUvs"),
      aInstanceMatrix: gl.getAttribLocation(this.prog, "aInstanceMatrix"),
      uWorldMatrix: gl.getUniformLocation(this.prog, "uWorldMatrix"),
      uViewMatrix: gl.getUniformLocation(this.prog, "uViewMatrix"),
      uProjectionMatrix: gl.getUniformLocation(this.prog, "uProjectionMatrix"),
      uCameraPosition: gl.getUniformLocation(this.prog, "uCameraPosition"),
      uRotationAxisVelocity: gl.getUniformLocation(this.prog, "uRotationAxisVelocity"),
      uTex: gl.getUniformLocation(this.prog, "uTex"),
      uItemCount: gl.getUniformLocation(this.prog, "uItemCount"),
      uAtlasSize: gl.getUniformLocation(this.prog, "uAtlasSize"),
    };

    const discData = new DiscGeometry(56, 1).data;
    this.indexCount = discData.indices.length;
    this.vao = makeVAO(
      gl,
      [
        [makeBuf(gl, discData.vertices, gl.STATIC_DRAW), this.locs.aModelPosition, 3],
        [makeBuf(gl, discData.uvs, gl.STATIC_DRAW), this.locs.aModelUvs, 2],
      ],
      discData.indices,
    );

    const ico = new IcosahedronGeometry().subdivide(1).spherize(this.SR);
    this.instPos = ico.vertices.map((v) => v.position);
    this.DISC_COUNT = ico.vertices.length;

    this.initInst(this.DISC_COUNT);
    this.initTex();
    this.ctrl = new ArcballControl(this.canvas, (dt) => this.onCtrlUpdate(dt));
    this.updCam();
    this.updProj();
    this.resize();
  }

  private drawFallbackTile(ctx: CanvasRenderingContext2D, x: number, y: number, cs: number, title: string) {
    const grad = ctx.createLinearGradient(x, y, x + cs, y + cs);
    grad.addColorStop(0, "#1c0926");
    grad.addColorStop(0.5, "#3b0764");
    grad.addColorStop(1, "#09090b");
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, cs, cs);
    ctx.fillStyle = "#d8b4fe";
    ctx.font = "bold 140px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const initials = title
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? "")
      .join("") || "DS";
    ctx.fillText(initials, x + cs / 2, y + cs / 2);
  }

  private initTex() {
    if (!this.gl) return;
    const gl = this.gl;
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    this.tex = tex;

    const n = Math.max(1, this.items.length);
    this.atlasSize = Math.ceil(Math.sqrt(n));
    const cs = 512;
    const cvs = document.createElement("canvas");
    const ctx = cvs.getContext("2d")!;
    cvs.width = this.atlasSize * cs;
    cvs.height = this.atlasSize * cs;

    // Seed immediate purple placeholder atlas so the sphere appears right away while photos load
    this.items.forEach((item, i) => {
      this.drawFallbackTile(ctx, (i % this.atlasSize) * cs, Math.floor(i / this.atlasSize) * cs, cs, item.title);
    });
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cvs);

    Promise.all(
      this.items.map(
        (item) =>
          new Promise<HTMLImageElement | null>((resolve) => {
            if (!item.image) return resolve(null);
            const img = new Image();
            img.crossOrigin = "anonymous";
            img.onload = () => resolve(img);
            img.onerror = () => resolve(null);
            img.src = item.image;
          }),
      ),
    ).then((imgs) => {
      if (this.destroyed || !this.gl || !this.tex) return;
      imgs.forEach((img, i) => {
        const x = (i % this.atlasSize) * cs;
        const y = Math.floor(i / this.atlasSize) * cs;
        if (img && img.naturalWidth > 0) {
          // Center-crop cover into square cell
          const sw = img.naturalWidth;
          const sh = img.naturalHeight;
          const side = Math.min(sw, sh);
          const sx = (sw - side) / 2;
          const sy = (sh - side) / 2;
          ctx.drawImage(img, sx, sy, side, side, x, y, cs, cs);
        } else {
          this.drawFallbackTile(ctx, x, y, cs, this.items[i]?.title ?? "DS");
        }
      });
      this.gl.bindTexture(this.gl.TEXTURE_2D, this.tex);
      this.gl.texImage2D(this.gl.TEXTURE_2D, 0, this.gl.RGBA, this.gl.RGBA, this.gl.UNSIGNED_BYTE, cvs);
      this.gl.generateMipmap(this.gl.TEXTURE_2D);
    });
  }

  private initInst(n: number) {
    if (!this.gl || !this.vao || !this.locs) return;
    const gl = this.gl;
    const ma = new Float32Array(n * 16);
    const ms: Float32Array[] = [];
    for (let i = 0; i < n; i++) {
      const ia = new Float32Array(ma.buffer, i * 16 * 4, 16);
      m4Identity(ia);
      ms.push(ia);
    }
    const buffer = gl.createBuffer();
    this.instances = { matricesArray: ma, matrices: ms, buffer };
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, ma.byteLength, gl.DYNAMIC_DRAW);
    for (let j = 0; j < 4; j++) {
      const loc = this.locs.aInstanceMatrix + j;
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 64, j * 16);
      gl.vertexAttribDivisor(loc, 1);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
    gl.bindVertexArray(null);
  }

  private animate(dt: number) {
    if (!this.gl || !this.ctrl || !this.instances) return;
    this.ctrl.update(dt, this.TFD);
    const pos = this.instPos.map((p) => v3TransformQuat(v3Create(), p, this.ctrl!.orientation));
    const sc = 0.25;
    const SI = 0.6;
    pos.forEach((p, i) => {
      const s = (Math.abs(p[2]!) / this.SR) * SI + (1 - SI);
      const fs = s * sc;
      const m = m4Create();
      m4Multiply(m, m, m4FromTranslation(m4Create(), v3Negate(v3Create(), p)));
      m4Multiply(m, m, m4TargetTo(m4Create(), [0, 0, 0], p, [0, 1, 0]));
      m4Multiply(m, m, m4FromScaling(m4Create(), [fs, fs, fs]));
      m4Multiply(m, m, m4FromTranslation(m4Create(), [0, 0, -this.SR]));
      m4Copy(this.instances!.matrices[i]!, m);
    });
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.instances.buffer);
    this.gl.bufferSubData(this.gl.ARRAY_BUFFER, 0, this.instances.matricesArray);
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, null);
    this.smoothRV = this.ctrl.rotationVelocity;
  }

  private render() {
    if (!this.gl || !this.prog || !this.locs || !this.ctrl) return;
    const gl = this.gl;
    gl.useProgram(this.prog);
    gl.enable(gl.CULL_FACE);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.uniformMatrix4fv(this.locs.uWorldMatrix, false, this.wm);
    gl.uniformMatrix4fv(this.locs.uViewMatrix, false, this.camera.view);
    gl.uniformMatrix4fv(this.locs.uProjectionMatrix, false, this.camera.projection);
    gl.uniform3f(this.locs.uCameraPosition, this.camera.position[0]!, this.camera.position[1]!, this.camera.position[2]!);
    gl.uniform4f(
      this.locs.uRotationAxisVelocity,
      this.ctrl.rotationAxis[0]!,
      this.ctrl.rotationAxis[1]!,
      this.ctrl.rotationAxis[2]!,
      this.smoothRV * 1.1,
    );
    gl.uniform1i(this.locs.uItemCount, Math.max(1, this.items.length));
    gl.uniform1i(this.locs.uAtlasSize, this.atlasSize);
    gl.uniform1i(this.locs.uTex, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);

    gl.bindVertexArray(this.vao);
    gl.drawElementsInstanced(gl.TRIANGLES, this.indexCount, gl.UNSIGNED_SHORT, 0, this.DISC_COUNT);
    gl.bindVertexArray(null);
  }

  private updCam() {
    m4TargetTo(this.camera.matrix, this.camera.position, [0, 0, 0], this.camera.up);
    m4Invert(this.camera.view, this.camera.matrix);
  }

  private updProj() {
    if (!this.gl) return;
    const c = this.gl.canvas as HTMLCanvasElement;
    this.camera.aspect = Math.max(0.1, c.clientWidth / Math.max(1, c.clientHeight));
    const h = this.SR * 0.35;
    const d = this.camera.position[2]!;
    this.camera.fov =
      this.camera.aspect > 1
        ? 2 * Math.atan(h / d)
        : 2 * Math.atan(h / this.camera.aspect / d);
    m4Perspective(this.camera.projection, this.camera.fov, this.camera.aspect, this.camera.near, this.camera.far);
  }

  private onCtrlUpdate(dt: number) {
    if (!this.ctrl) return;
    const ts = dt / this.TFD + 0.0001;
    let damp = 5 / ts;
    let ctz = 3 * this.scaleFactor;
    const mv = this.ctrl.isPointerDown || Math.abs(this.smoothRV) > 0.01;
    if (mv !== this.movActive) {
      this.movActive = mv;
      this.onMove(mv);
    }
    if (!this.ctrl.isPointerDown) {
      const ni = this.findNearest();
      const ii = ni % Math.max(1, this.items.length);
      this.onActive(ii);
      this.ctrl.snapTargetDirection = v3Normalize(v3Create(), this.getVWP(ni));
    } else {
      ctz += this.ctrl.rotationVelocity * 80 + 2.5;
      damp = 7 / ts;
    }
    this.camera.position[2] = this.camera.position[2]! + (ctz - this.camera.position[2]!) / damp;
    this.updCam();
  }

  private findNearest(): number {
    if (!this.ctrl) return 0;
    const n = this.ctrl.snapDirection;
    const inv = qConjugate(qCreate(), this.ctrl.orientation);
    const nt = v3TransformQuat(v3Create(), n, inv);
    let mx = -Infinity;
    let ni = 0;
    this.instPos.forEach((p, i) => {
      const d = v3Dot(nt, p);
      if (d > mx) {
        mx = d;
        ni = i;
      }
    });
    return ni;
  }

  private getVWP(i: number): V3 {
    return v3TransformQuat(v3Create(), this.instPos[i]!, this.ctrl!.orientation);
  }
}

// ─── React Wrapper ───────────────────────────────────────────────────────────

export default function HallOfFameGlobe({
  items,
  scale = 0.95,
  onItemAction,
}: HallOfFameGlobeProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [activeItem, setActiveItem] = useState<GlobeMenuItem | null>(items[0] ?? null);
  const [isMoving, setIsMoving] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const safeItems: GlobeMenuItem[] =
      items.length > 0
        ? items
        : [
            {
              id: "placeholder",
              image: "",
              title: "Denver Spotlight",
              description: "Hall of Fame",
            },
          ];

    const handleActive = (idx: number) => {
      setActiveItem(safeItems[idx % safeItems.length] ?? null);
    };

    const sketch = new InfiniteGridMenu(canvas, safeItems, handleActive, setIsMoving, scale);
    sketch.start();

    const onResize = () => sketch.resize();
    window.addEventListener("resize", onResize);
    onResize();

    return () => {
      window.removeEventListener("resize", onResize);
      sketch.destroy();
    };
  }, [items, scale]);

  return (
    <div className="relative h-full w-full select-none overflow-hidden">
      <canvas
        ref={canvasRef}
        className="relative h-full w-full cursor-grab outline-none active:cursor-grabbing"
      />

      {activeItem && (
        <>
          {/* Left Floating Title (Desktop) */}
          <h2
            className={`pointer-events-none absolute left-6 top-1/2 hidden max-w-[260px] -translate-y-1/2 font-heading text-3xl font-extrabold tracking-tight text-white drop-shadow-[0_0_28px_rgba(0,0,0,0.9)] transition-all duration-500 lg:left-12 lg:block lg:text-4xl ${
              isMoving ? "translate-x-4 opacity-0 duration-100" : "translate-x-0 opacity-100"
            }`}
          >
            {activeItem.title}
          </h2>

          {/* Right Floating Category (Desktop) */}
          <p
            className={`pointer-events-none absolute right-6 top-1/2 hidden max-w-[200px] -translate-y-1/2 text-right font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#d8b4fe] drop-shadow-[0_0_20px_rgba(0,0,0,0.9)] transition-all duration-500 lg:right-12 lg:block lg:text-sm ${
              isMoving ? "-translate-x-4 opacity-0 duration-100" : "translate-x-0 opacity-100"
            }`}
          >
            {activeItem.description}
            {activeItem.year ? (
              <span className="mt-1 block font-mono text-[11px] font-normal text-neutral-400">
                Class of {activeItem.year}
              </span>
            ) : null}
          </p>

          {/* Compact Mobile Title + Category Pill */}
          <div
            className={`pointer-events-none absolute inset-x-6 bottom-24 text-center transition-all duration-300 lg:hidden ${
              isMoving ? "translate-y-2 opacity-0" : "translate-y-0 opacity-100"
            }`}
          >
            <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[#d8b4fe]">
              {activeItem.description}
            </p>
            <h2 className="mt-1 font-heading text-2xl font-extrabold text-white drop-shadow-[0_2px_16px_rgba(0,0,0,0.9)]">
              {activeItem.title}
            </h2>
          </div>

          {/* Center Bottom Action Button */}
          <button
            type="button"
            onClick={() => onItemAction?.(activeItem)}
            aria-label={`Open profile for ${activeItem.title}`}
            className={`absolute left-1/2 z-10 flex h-14 w-14 -translate-x-1/2 cursor-pointer items-center justify-center rounded-full border-2 border-black bg-gradient-to-br from-[#D50AE7] to-[#9333ea] text-white shadow-[0_0_28px_rgba(213,10,231,0.55)] transition-all hover:scale-110 hover:shadow-[0_0_36px_rgba(213,10,231,0.85)] ${
              isMoving
                ? "-bottom-16 scale-0 opacity-0 pointer-events-none duration-150"
                : "bottom-7 scale-100 opacity-100 duration-500"
            }`}
          >
            <ArrowUpRight className="h-6 w-6" />
          </button>
        </>
      )}
    </div>
  );
}
