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
    uniform float uNoise;
    uniform float uBandWidth;
    uniform float uIntensity;
    uniform float uCenterGap;

    varying vec2 vUv;

    float plasmaBand(float distanceToCurve, float width) {
      float m = distanceToCurve / max(width, 0.0001);
      return 1.0 - exp(-6.0 / exp(6.0 * m));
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

      /*
       * Main vertical spines.
       * Lower-frequency terms control the overall path.
       * Higher-frequency terms create curls and reversals.
       */

      float leftSpine =
        -0.86 +
        uCurl * (
          0.52 * sin(y * 1.05 + 0.68 * sin(y * 1.95)) +
          0.24 * sin(y * 2.65 - 0.75) +
          0.12 * sin(y * 4.70 + 1.20)
        );

      float rightSpine =
        0.88 +
        uCurl * (
          0.50 * sin(y * 1.00 + 2.10 + 0.64 * sin(y * 2.10)) +
          0.23 * sin(y * 2.80 + 0.65) +
          0.12 * sin(y * 4.90 - 0.45)
        );

      float leftLocal =
        0.09 * sin(y * 3.30 + p.x * 1.8) +
        0.045 * sin(y * 6.20 - p.x * 1.25);

      float rightLocal =
        0.09 * sin(y * 3.15 - p.x * 1.9 + 1.3) +
        0.045 * sin(y * 5.90 + p.x * 1.35);

      float leftWidth =
        0.17 +
        0.045 * (0.5 + 0.5 * sin(y * 1.55 + 0.3));

      float rightWidth =
        0.17 +
        0.045 * (0.5 + 0.5 * sin(y * 1.45 + 2.1));

      /*
       * Main ribbons.
       */

      float leftMain =
        plasmaBand(
          abs(p.x - leftSpine - leftLocal),
          leftWidth
        );

      float rightMain =
        plasmaBand(
          abs(p.x - rightSpine - rightLocal),
          rightWidth
        );

      /*
       * Outer folds.
       */

      float leftOuter1 =
        plasmaBand(
          abs(
            p.x -
            (
              leftSpine -
              0.30 +
              0.075 * sin(y * 2.20 + 1.1)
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
              0.10 * sin(y * 1.65 - 0.8)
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
              0.075 * sin(y * 2.35 - 0.7)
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
              0.10 * sin(y * 1.75 + 0.9)
            )
          ),
          rightWidth * 0.52
        ) * 0.38;

      /*
       * Inner folds.
       * These are intentionally allowed to move farther
       * towards the page centre.
       */

      float leftInner1 =
        plasmaBand(
          abs(
            p.x -
            (
              leftSpine +
              0.24 +
              0.085 * sin(y * 3.35 - 0.25)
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
              0.115 * sin(y * 2.40 + 1.15)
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
              0.085 * sin(y * 3.20 + 1.45)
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
              0.115 * sin(y * 2.55 - 0.95)
            )
          ),
          rightWidth * 0.48
        ) * 0.32;

      /*
       * Additional narrow travelling folds.
       * These make the structure remain visually populated
       * throughout the full 260vh plasma canvas.
       */

      float leftTravel =
        plasmaBand(
          abs(
            p.x -
            (
              leftSpine -
              0.12 +
              0.18 * sin(y * 1.85 + 0.8) *
              sin(y * 0.62)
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
              0.18 * sin(y * 1.95 - 0.5) *
              sin(y * 0.67 + 1.2)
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
                max(leftInner2, leftTravel)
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
                max(rightInner2, rightTravel)
              )
            )
          )
        );

      float w = max(leftField, rightField);

      /*
       * Keep the centre quieter rather than completely empty.
       *
       * The mask never reaches zero, so occasional inner
       * folds can remain visible behind central content.
       */

      float centerDistance = abs(p.x);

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

      /*
       * Very gentle vertical fade only at the physical
       * limits of the oversized canvas.
       */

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
          clamp(w, 0.0, 1.0),
          uBandWidth
        );

      w *= uIntensity;

      /*
       * Static grain.
       */

      float grain =
        fract(
          sin(
            dot(
              gl_FragCoord.xy,
              vec2(12.9898, 78.233)
            )
          ) * 43758.5453
        ) - 0.5;

      vec3 col = uColor * w;

      col +=
        grain *
        uNoise *
        w;

      col =
        clamp(
          col,
          0.0,
          1.0
        ) * w;

      gl_FragColor =
        vec4(
          col,
          w
        );
    }
  `;

  const scene = new THREE.Scene();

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
          value: new THREE.Vector2(1, 1)
        },
        uColor: {
          value: new THREE.Color("#a7b5c7")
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
        uNoise: {
          value: 0.055
        },
        uBandWidth: {
          value: 0.34
        },
        uIntensity: {
          value: 0.88
        },
        uCenterGap: {
          value: 0.16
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
        powerPreference: "high-performance",
        alpha: true
      });

    renderer.setPixelRatio(1);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    container.append(renderer.domElement);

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

      renderer.render(
        scene,
        camera
      );
    };

    renderPlasmaBand();

    if ("ResizeObserver" in window) {
      new ResizeObserver(
        renderPlasmaBand
      ).observe(container);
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