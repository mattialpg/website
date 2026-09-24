import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";

const container = document.querySelector(".site-plasma-band");

if (container) {
  const vertexShader = `
    varying vec2 vUv;

    void main() {
      vUv = uv;
      gl_Position = vec4(position, 1.0);
    }
  `;

  const fragmentShader = `
    precision mediump float;

    uniform vec2 uCanvas;
    uniform vec3 uColor;
    uniform float uScale;
    uniform float uFrequency;
    uniform float uCurl;
    uniform float uBandWidth;
    uniform float uIntensity;
    uniform float uCenterGap;
    uniform float uDotSpacing;
    uniform vec2 uGradientRect;
    uniform vec2 uCanvasOrigin;

    varying vec2 vUv;

    float plasmaBand(float distanceToCurve, float width) {
      float m = distanceToCurve / max(width, 0.0001);
      return 1.0 - exp(-6.0 / exp(6.0 * m));
    }

    float hash21(vec2 p) {
      return fract(
        sin(dot(p, vec2(12.9898, 78.233))) *
        43758.5453
      );
    }

    void main() {
      vec2 p = vUv * 2.0 - 1.0;
      float aspect = uCanvas.x / uCanvas.y;

      if (aspect > 1.0) {
        p.x *= aspect;
      } else {
        p.y /= aspect;
      }

      p /= max(uScale, 0.0001);

      float y = p.y * uFrequency;

      float leftSpine =
        -0.86 +
        uCurl * (
          0.52 * sin(
            y * 1.05 +
            0.68 * sin(y * 1.95)
          ) +
          0.24 * sin(
            y * 2.65 - 0.75
          ) +
          0.12 * sin(
            y * 4.70 + 1.20
          )
        );

      float rightSpine =
        0.88 +
        uCurl * (
          0.50 * sin(
            y * 1.00 +
            2.10 +
            0.64 * sin(y * 2.10)
          ) +
          0.23 * sin(
            y * 2.80 + 0.65
          ) +
          0.12 * sin(
            y * 4.90 - 0.45
          )
        );

      float leftLocal =
        0.09 * sin(
          y * 3.30 +
          p.x * 1.80
        ) +
        0.045 * sin(
          y * 6.20 -
          p.x * 1.25
        );

      float rightLocal =
        0.09 * sin(
          y * 3.15 -
          p.x * 1.90 +
          1.30
        ) +
        0.045 * sin(
          y * 5.90 +
          p.x * 1.35
        );

      float leftWidth =
        0.17 +
        0.045 * (
          0.5 +
          0.5 * sin(
            y * 1.55 + 0.30
          )
        );

      float rightWidth =
        0.17 +
        0.045 * (
          0.5 +
          0.5 * sin(
            y * 1.45 + 2.10
          )
        );

      float leftMain =
        plasmaBand(
          abs(
            p.x -
            leftSpine -
            leftLocal
          ),
          leftWidth
        );

      float rightMain =
        plasmaBand(
          abs(
            p.x -
            rightSpine -
            rightLocal
          ),
          rightWidth
        );

      float leftOuter1 =
        plasmaBand(
          abs(
            p.x -
            (
              leftSpine -
              0.30 +
              0.075 * sin(
                y * 2.20 + 1.10
              )
            )
          ),
          leftWidth * 0.70
        ) * 0.55;

      float leftOuter2 =
        plasmaBand(
          abs(
            p.x -
            (
              leftSpine -
              0.55 +
              0.10 * sin(
                y * 1.65 - 0.80
              )
            )
          ),
          leftWidth * 0.52
        ) * 0.38;

      float rightOuter1 =
        plasmaBand(
          abs(
            p.x -
            (
              rightSpine +
              0.30 +
              0.075 * sin(
                y * 2.35 - 0.70
              )
            )
          ),
          rightWidth * 0.70
        ) * 0.55;

      float rightOuter2 =
        plasmaBand(
          abs(
            p.x -
            (
              rightSpine +
              0.55 +
              0.10 * sin(
                y * 1.75 + 0.90
              )
            )
          ),
          rightWidth * 0.52
        ) * 0.38;

      float leftInner1 =
        plasmaBand(
          abs(
            p.x -
            (
              leftSpine +
              0.24 +
              0.085 * sin(
                y * 3.35 - 0.25
              )
            )
          ),
          leftWidth * 0.62
        ) * 0.50;

      float leftInner2 =
        plasmaBand(
          abs(
            p.x -
            (
              leftSpine +
              0.43 +
              0.115 * sin(
                y * 2.40 + 1.15
              )
            )
          ),
          leftWidth * 0.48
        ) * 0.32;

      float rightInner1 =
        plasmaBand(
          abs(
            p.x -
            (
              rightSpine -
              0.24 +
              0.085 * sin(
                y * 3.20 + 1.45
              )
            )
          ),
          rightWidth * 0.62
        ) * 0.50;

      float rightInner2 =
        plasmaBand(
          abs(
            p.x -
            (
              rightSpine -
              0.43 +
              0.115 * sin(
                y * 2.55 - 0.95
              )
            )
          ),
          rightWidth * 0.48
        ) * 0.32;

      float leftTravel =
        plasmaBand(
          abs(
            p.x -
            (
              leftSpine -
              0.12 +
              0.18 *
              sin(
                y * 1.85 + 0.80
              ) *
              sin(
                y * 0.62
              )
            )
          ),
          leftWidth * 0.38
        ) * 0.34;

      float rightTravel =
        plasmaBand(
          abs(
            p.x -
            (
              rightSpine +
              0.12 +
              0.18 *
              sin(
                y * 1.95 - 0.50
              ) *
              sin(
                y * 0.67 + 1.20
              )
            )
          ),
          rightWidth * 0.38
        ) * 0.34;

      float leftField =
        max(
          leftMain,
          max(
            leftOuter1,
            max(
              leftOuter2,
              max(
                leftInner1,
                max(
                  leftInner2,
                  leftTravel
                )
              )
            )
          )
        );

      float rightField =
        max(
          rightMain,
          max(
            rightOuter1,
            max(
              rightOuter2,
              max(
                rightInner1,
                max(
                  rightInner2,
                  rightTravel
                )
              )
            )
          )
        );

      float w =
        max(
          leftField,
          rightField
        );

      float centerDistance =
        abs(p.x);

      float centerMask =
        mix(
          0.16,
          1.0,
          smoothstep(
            uCenterGap,
            uCenterGap + 0.28,
            centerDistance
          )
        );

      w *= centerMask;

      float verticalFade =
        smoothstep(
          0.0,
          0.035,
          vUv.y
        ) *
        smoothstep(
          0.0,
          0.035,
          1.0 - vUv.y
        );

      w *= verticalFade;

      w =
        pow(
          clamp(
            w,
            0.0,
            1.0
          ),
          uBandWidth
        );

      w *= uIntensity;

      vec2 gridPosition =
        gl_FragCoord.xy /
        uDotSpacing;

      vec2 gridCell =
        floor(gridPosition);

      vec2 cellCenter =
        (
          fract(gridPosition) -
          0.5
        ) * uDotSpacing;

      float cellVariation =
        hash21(gridCell);

      float radiusPx =
        mix(
          1.15,
          2.40,
          clamp(
            w,
            0.0,
            1.0
          )
        );

      radiusPx *=
        mix(
          0.92,
          1.08,
          cellVariation
        );

      float distancePx =
        length(cellCenter);

      float edgeWidth =
        max(
          0.70,
          fwidth(distancePx)
        );

      float dotShape =
        1.0 -
        smoothstep(
          radiusPx - edgeWidth,
          radiusPx + edgeWidth,
          distancePx
        );

      float plasmaStrength =
        smoothstep(
          0.03,
          0.95,
          w
        );

      float alpha =
        dotShape *
        plasmaStrength *
        clamp(
          w,
          0.0,
          1.0
        );

      alpha *=
        mix(
          0.84,
          1.0,
          cellVariation
        );

      float viewportX =
        clamp(
          (
            vUv.x * uCanvas.x +
            uCanvasOrigin.x -
            uGradientRect.x
          ) /
          uGradientRect.y,
          0.0,
          1.0
        );

      float distanceFromGradientCenter =
        abs(
          viewportX - 0.5
        ) * 2.0;

      float gradientAlpha =
        0.10 +
        0.90 * (
          1.0 -
          pow(
            clamp(
              distanceFromGradientCenter,
              0.0,
              1.0
            ),
            2.2
          )
        );

      vec3 col =
        uColor *
        alpha *
        (1.0 - gradientAlpha);

      float combinedAlpha =
        gradientAlpha +
        alpha *
        (1.0 - gradientAlpha);

      gl_FragColor =
        vec4(
          col,
          combinedAlpha
        );
    }
  `;

  const scene =
    new THREE.Scene();

  const camera =
    new THREE.OrthographicCamera(
      -1,
      1,
      1,
      -1,
      0,
      1
    );

  const geometry =
    new THREE.PlaneGeometry(
      2,
      2
    );

  const material =
    new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: true,
      premultipliedAlpha: true,
      uniforms: {
        uCanvas: {
          value:
            new THREE.Vector2(
              1,
              1
            )
        },
        uColor: {
          value:
            new THREE.Color(
              "#c1cddd"
            )
        },
        uScale: {
          value: 1.08
        },
        uFrequency: {
          value: 1.55
        },
        uCurl: {
          value: 0.82
        },
        uBandWidth: {
          value: 0.34
        },
        uIntensity: {
          value: 0.88
        },
        uCenterGap: {
          value: 0.16
        },
        uDotSpacing: {
          value: 10.0
        },
        uGradientRect: {
          value:
            new THREE.Vector2(
              0,
              1
            )
        },
        uCanvasOrigin: {
          value:
            new THREE.Vector2(
              0,
              0
            )
        }
      }
    });

  const mesh =
    new THREE.Mesh(
      geometry,
      material
    );

  scene.add(mesh);

  try {
    const renderer =
      new THREE.WebGLRenderer({
        antialias: false,
        powerPreference:
          "high-performance",
        alpha: true
      });

    renderer.setPixelRatio(1);

    renderer.setClearColor(
      0x000000,
      0
    );

    renderer.outputColorSpace =
      THREE.SRGBColorSpace;

    container.append(
      renderer.domElement
    );

    const renderPlasmaBand = () => {
      const width =
        Math.max(
          1,
          container.clientWidth
        );

      const height =
        Math.max(
          1,
          container.clientHeight
        );

      renderer.setSize(
        width,
        height,
        false
      );

      material.uniforms.uCanvas.value.set(
        width,
        height
      );

      const gradientSection =
        document.querySelector(
          ".section:not(.hero)"
        );

      const gradientRect =
        gradientSection?.getBoundingClientRect();

      material.uniforms.uGradientRect.value.set(
        gradientRect?.left || 0,
        gradientRect?.width || window.innerWidth
      );

      material.uniforms.uCanvasOrigin.value.set(
        container.getBoundingClientRect().left,
        -window.innerHeight * 0.80
      );

      renderer.render(
        scene,
        camera
      );
    };

    renderPlasmaBand();

    if ("ResizeObserver" in window) {
      new ResizeObserver(
        renderPlasmaBand
      ).observe(
        container
      );
    } else {
      window.addEventListener(
        "resize",
        renderPlasmaBand,
        {
          passive: true
        }
      );
    }
  } catch {
    geometry.dispose();
    material.dispose();
  }
}