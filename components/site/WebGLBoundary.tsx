"use client";

import { Component, type ReactNode } from "react";

/**
 * Contains a decorative WebGL effect (three / R3F / ogl). Those libraries
 * throw from an effect when a GL context can't be created — WebGL disabled,
 * GPU blocklisted, Lockdown Mode, some corporate browsers, headless Chrome —
 * and an uncaught effect error unmounts the whole tree, leaving Next's
 * "This page couldn't load" screen. Here it just swaps in `fallback`.
 */
export default class WebGLBoundary extends Component<
  { children: ReactNode; fallback?: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    if (process.env.NODE_ENV !== "production") {
      console.warn("[WebGLBoundary] effect disabled:", error);
    }
  }

  render() {
    return this.state.failed ? (this.props.fallback ?? null) : this.props.children;
  }
}
