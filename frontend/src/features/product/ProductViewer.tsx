import { Suspense, lazy, useEffect, useRef, useState, type RefObject } from "react";
import { Canvas } from "@react-three/fiber";
import { ContactShadows, OrbitControls } from "@react-three/drei";
import { ACESFilmicToneMapping, Color } from "three";
const CurtainModel = lazy(() =>
  import("../../three/CurtainModel").then((module) => ({ default: module.CurtainModel })),
);
import type { CurtainHandle, CurtainProduct, CurtainVariant } from "../../types/curtain";
import { LoadingFallback } from "../../components/common/LoadingFallback";
import { strings } from "../../strings";
import { warmModelCache } from "../../lib/model-preloader";

export interface ProductViewerProps {
  product: CurtainProduct;
  variant: CurtainVariant;
  adjustments: Record<string, number>;
  isOpen: boolean;
  onReady: () => void;
  onOpen: () => void;
  onClose: () => void;
  handleRef?: RefObject<CurtainHandle | null>;
}

function supportsWebGL(): boolean {
  try {
    return Boolean(document.createElement("canvas").getContext("webgl2"));
  } catch {
    return false;
  }
}

export function ProductViewer({
  product,
  variant,
  adjustments,
  isOpen,
  onReady,
  onOpen,
  onClose,
  handleRef,
}: ProductViewerProps) {
  const localHandleRef = useRef<CurtainHandle | null>(null);
  const modelHandle = handleRef ?? localHandleRef;
  const [webglAvailable] = useState(supportsWebGL);

  useEffect(() => {
    warmModelCache(product.model_file);
  }, [product.model_file]);

  if (!webglAvailable) {
    return (
      <div className="product-viewer product-viewer--fallback">
        <picture>
          <source
            type="image/webp"
            srcSet="/video/poster_scene-01-desktop-640.webp 640w, /video/poster_scene-01-desktop-960.webp 960w, /video/poster_scene-01-desktop-1280.webp 1280w"
            sizes="(max-width: 900px) 100vw, 50vw"
          />
          <img src="/video/poster_scene-01-desktop-1280.webp" alt="" />
        </picture>
        <div className="product-viewer__fallback-copy">
          <strong>{strings.webglUnsupported}</strong>
          <p>{strings.webglUnsupportedHint}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="product-viewer" data-glisse-backdrop="">
      <Canvas
        dpr={[1, 1.7]}
        camera={{ position: [0, 1.35, 3.5], fov: 42, near: 0.05, far: 20 }}
        gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
        onCreated={({ gl, scene }) => {
          gl.toneMapping = ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
          scene.background = new Color("#25201c");
        }}
      >
        <ambientLight intensity={1.35} color="#f1dfc6" />
        <directionalLight position={[2.5, 4, 3]} intensity={2.2} color="#fff2df" />
        <directionalLight position={[-3, 2, 1]} intensity={0.8} color="#d6b58c" />
        <Suspense fallback={null}>
          <CurtainModel
            ref={modelHandle}
            product={product}
            variant={variant}
            adjustments={adjustments}
            isSelected
            isHovered={false}
            onSelect={() => undefined}
            onHoverChange={() => undefined}
            onReady={onReady}
            placement="preview"
          />
        </Suspense>
        <ContactShadows position={[0, 0.01, 0]} opacity={0.32} scale={4} blur={2.2} far={2} />
        <OrbitControls
          makeDefault
          target={[0, 1.15, 0]}
          enableDamping
          dampingFactor={0.08}
          minDistance={2.7}
          maxDistance={5.6}
          minPolarAngle={Math.PI * 0.3}
          maxPolarAngle={Math.PI * 0.62}
          minAzimuthAngle={-0.8}
          maxAzimuthAngle={0.8}
        />
      </Canvas>
      <div className="product-viewer__actions">
        <button type="button" onClick={() => { onOpen(); modelHandle.current?.open(); }}>
          {strings.openCurtain}
        </button>
        <button type="button" onClick={() => { onClose(); modelHandle.current?.close(); }}>
          {strings.closeCurtain}
        </button>
      </div>
      <span className="sr-only">
        {isOpen ? strings.curtainOpenState : strings.curtainClosedState}
      </span>
    </div>
  );
}
