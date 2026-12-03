import {
  Component,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  lazy,
  type CSSProperties,
  type ErrorInfo,
  type ReactNode,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, useGLTF, useProgress } from "@react-three/drei";
import { Glass } from "glisse";
import {
  ACESFilmicToneMapping,
  Color,
  Object3D,
  type SpotLight,
  type Vector3,
} from "three";
import {
  createDefaultAdjustments,
  createDefaultCurtainSelections,
  curtainProducts,
  getCurtainProduct,
} from "../data/asset-manifest";
import {
  curtainColors,
  curtainControls,
  curtainFabrics,
  curtainPatterns,
  getCurtainControl,
  isCompatibleColor,
  isCompatibleFabric,
  isCompatiblePattern,
} from "../data/curtain-options";
import { strings } from "../data/strings";
const CurtainModel = lazy(() =>
  import("../three/CurtainModel").then((module) => ({ default: module.CurtainModel })),
);
import {
  getCameraTarget,
  getReservedSlotTransform,
  getWallGeometry,
  storeDimensions,
  storeLayout,
} from "../three/StoreLayout";
import type {
  ColorId,
  CurtainAdjustmentId,
  CurtainHandle,
  CurtainProduct,
  CurtainVariant,
  FabricId,
  PatternId,
  PilotSceneProps,
} from "../types/curtain";
import type { SceneVideoMetadata } from "../types/scene";

function toPersianDigits(value: number | string): string {
  return String(value).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)] ?? digit);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function supportsWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

interface ModelErrorBoundaryProps {
  children: ReactNode;
  onError: (error: Error) => void;
}

interface ModelErrorBoundaryState {
  hasError: boolean;
}

class ModelErrorBoundary extends Component<
  ModelErrorBoundaryProps,
  ModelErrorBoundaryState
> {
  state: ModelErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ModelErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, _errorInfo: ErrorInfo) {
    this.props.onError(error);
  }

  render() {
    return this.state.hasError ? null : this.props.children;
  }
}

function CameraRig({ metadata }: { metadata: PilotSceneProps["metadata"] }) {
  const camera = useThree((state) => state.camera);
  const controls = useThree((state) => state.controls) as
    | ({ target: Vector3 } & Record<string, unknown>)
    | null;

  useEffect(() => {
    camera.position.set(...metadata.camera_pose.position);
    camera.quaternion.set(...metadata.camera_pose.quaternion);
    if ("fov" in camera) {
      camera.fov = metadata.camera_pose.fov_degrees;
      camera.updateProjectionMatrix();
    }
  }, [camera, metadata.camera_pose]);

  useFrame(() => {
    camera.position.x = clamp(camera.position.x, -2.4, 2.4);
    camera.position.y = clamp(camera.position.y, 1.05, 2.2);
    camera.position.z = clamp(camera.position.z, -1.25, 2.2);
    controls?.target.set(
      clamp(controls.target.x, -1.2, 1.2),
      clamp(controls.target.y, 1.1, 2.05),
      clamp(controls.target.z, -7.8, -3.2),
    );
  });

  return null;
}

function ContextWatcher({
  onLost,
  onRestored,
}: {
  onLost: () => void;
  onRestored: () => void;
}) {
  const gl = useThree((state) => state.gl);

  useEffect(() => {
    const canvas = gl.domElement;
    const handleLost = (event: Event) => {
      event.preventDefault();
      onLost();
    };
    const handleRestored = () => onRestored();

    canvas.addEventListener("webglcontextlost", handleLost);
    canvas.addEventListener("webglcontextrestored", handleRestored);
    return () => {
      canvas.removeEventListener("webglcontextlost", handleLost);
      canvas.removeEventListener("webglcontextrestored", handleRestored);
    };
  }, [gl, onLost, onRestored]);

  return null;
}

function CurtainSpot({ product }: { product: CurtainProduct }) {
  const lightRef = useRef<SpotLight>(null);
  const target = useMemo(() => new Object3D(), []);
  const x = product.placement.position[0];
  const z = -product.placement.position[2];
  const inward = product.placement.side === "left" ? 1 : -1;

  useEffect(() => {
    if (lightRef.current) lightRef.current.target = target;
  }, [target]);

  return (
    <>
      <spotLight
        ref={lightRef}
        position={[x + inward * 0.75, 2.9, z + 0.25]}
        target={target}
        color="#ffd7a1"
        intensity={22}
        distance={4.2}
        angle={0.52}
        penumbra={0.82}
        decay={1.4}
      />
      <primitive object={target} position={[x, 1.3, z]} />
    </>
  );
}

function StoreEnvironment() {
  const floorZ = -storeDimensions.length / 2;
  const reservedSlots = storeLayout.reserved_slots;

  return (
    <group>
      <mesh position={[0, 0, floorZ]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[storeDimensions.width, storeDimensions.length]} />
        <meshStandardMaterial color="#6b5c50" roughness={0.72} metalness={0.05} />
      </mesh>

      <mesh position={[0, storeDimensions.height, floorZ]} rotation-x={Math.PI / 2}>
        <planeGeometry args={[storeDimensions.width, storeDimensions.length]} />
        <meshStandardMaterial color="#302722" roughness={0.88} />
      </mesh>

      {(["left", "right"] as const).map((side) => {
        const wall = getWallGeometry(side);
        return (
          <mesh key={side} position={wall.position} receiveShadow>
            <boxGeometry args={wall.args} />
            <meshStandardMaterial color="#8b7767" roughness={0.86} />
          </mesh>
        );
      })}

      <mesh position={[0, storeDimensions.height / 2, -storeDimensions.length - 0.1]}>
        <boxGeometry args={[storeDimensions.width + 0.4, storeDimensions.height, 0.2]} />
        <meshStandardMaterial color="#786454" roughness={0.9} />
      </mesh>

      {curtainProducts.map((product) => (
        <group
          key={`niche-${product.id}`}
          position={[
            product.placement.position[0] +
              (product.placement.side === "left" ? 0.04 : -0.04),
            1.38,
            -product.placement.position[2],
          ]}
          rotation-y={
            product.placement.side === "left" ? Math.PI / 2 : -Math.PI / 2
          }
        >
          <mesh>
            <planeGeometry args={[1.55, 2.72]} />
            <meshStandardMaterial color="#51443b" roughness={0.92} />
          </mesh>
          <mesh position={[0, 1.52, 0.015]}>
            <boxGeometry args={[1.55, 0.035, 0.025]} />
            <meshStandardMaterial
              color="#d7b56d"
              emissive="#8c6b32"
              emissiveIntensity={0.6}
              metalness={0.55}
              roughness={0.32}
            />
          </mesh>
        </group>
      ))}

      {reservedSlots.map((slot) => {
        const transform = getReservedSlotTransform(slot.side, slot.slot_index);
        return (
          <group
            key={`${slot.wall_key}-${slot.slot_index}`}
            position={[
              transform.position[0] + (slot.side === "left" ? 0.06 : -0.06),
              1.35,
              transform.position[2],
            ]}
            rotation-y={transform.rotationY}
          >
            <mesh>
              <planeGeometry args={[1.35, 2.5]} />
              <meshBasicMaterial color="#d7b56d" transparent opacity={0.055} />
            </mesh>
            <mesh>
              <planeGeometry args={[1.43, 2.58]} />
              <meshBasicMaterial
                color="#d7b56d"
                wireframe
                transparent
                opacity={0.22}
              />
            </mesh>
          </group>
        );
      })}

      {curtainProducts.map((product) => (
        <CurtainSpot key={`light-${product.id}`} product={product} />
      ))}

      {[-2.4, 0, 2.4].map((z) => (
        <mesh key={z} position={[0, 3.14, z - 3.8]}>
          <boxGeometry args={[2.7, 0.025, 0.065]} />
          <meshStandardMaterial
            color="#fff0cf"
            emissive="#ffe2aa"
            emissiveIntensity={1.7}
          />
        </mesh>
      ))}

      <ambientLight intensity={1.2} color="#d9c8b2" />
      <hemisphereLight args={["#f6e8d2", "#33251d", 1.15]} />
      <directionalLight position={[0, 3.4, 1.8]} intensity={1.5} color="#fff2dc" />
    </group>
  );
}

function ModelLoadingOverlay({
  readyCount,
  errorCount,
  progress,
}: {
  readyCount: number;
  errorCount: number;
  progress: number;
}) {
  const completed = readyCount + errorCount;
  const modelProgress = Math.round((completed / curtainProducts.length) * 100);
  const displayProgress = Math.max(progress, modelProgress);

  return (
    <div className="pilot__loading" role="status" aria-live="polite">
      <Glass variant="clear" style={{ borderRadius: 22 }}>
        <div className="pilot__loading-mark" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <p>{strings.loadingModels}</p>
        <small>{strings.loadingModelsProgress}</small>
        <div
          className="pilot__progress"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={displayProgress}
        >
          <span style={{ width: `${displayProgress}%` }} />
        </div>
      </Glass>
    </div>
  );
}

function SceneFallback({ metadata }: { metadata: SceneVideoMetadata }) {
  const srcSet = metadata.poster_sources?.map((source) => `${source.src} ${source.width}w`).join(", ");
  return (
    <div className="pilot__fallback">
      <picture>
        {srcSet && <source type="image/webp" srcSet={srcSet} sizes="100vw" />}
        <img src={metadata.poster_file} alt="" />
      </picture>
      <Glass variant="clear" style={{ borderRadius: 24 }}>
        <p className="pilot__eyebrow">{strings.brand}</p>
        <h2>{strings.webglUnsupported}</h2>
        <p>{strings.webglUnsupportedHint}</p>
      </Glass>
    </div>
  );
}

function ContextRecovery({
  isRestored,
  onContinue,
}: {
  isRestored: boolean;
  onContinue: () => void;
}) {
  return (
    <div className="pilot__context" role="alert">
      <Glass variant="clear" style={{ borderRadius: 24 }}>
        <p className="pilot__eyebrow">{strings.showroom}</p>
        <h2>{isRestored ? strings.contextRestored : strings.contextLost}</h2>
        {!isRestored && <p>{strings.contextLostHint}</p>}
        <button className="pilot__primary" type="button" onClick={onContinue}>
          {strings.continue}
        </button>
      </Glass>
    </div>
  );
}

export function PilotScene({
  metadata,
  isClosing = false,
  onBack,
  onOpenProduct,
}: PilotSceneProps) {
  const products = curtainProducts;
  const initialProductId = products[0]?.id ?? "";
  const [selectedProductId, setSelectedProductId] = useState(initialProductId);
  const [hoveredProductId, setHoveredProductId] = useState<string | null>(null);
  const [variants, setVariants] = useState<Record<string, CurtainVariant>>(
    createDefaultCurtainSelections,
  );
  const [adjustments, setAdjustments] = useState<
    Record<string, Record<string, number>>
  >(() =>
    Object.fromEntries(
      products.map((product) => [
        product.id,
        createDefaultAdjustments(product),
      ]),
    ),
  );
  const [openProducts, setOpenProducts] = useState<Record<string, boolean>>({});
  const [readyProductIds, setReadyProductIds] = useState<string[]>([]);
  const [mountedProductIds, setMountedProductIds] = useState<string[]>(() => [initialProductId]);
  const [failedProducts, setFailedProducts] = useState<Record<string, boolean>>({});
  const [retryVersions, setRetryVersions] = useState<Record<string, number>>({});
  const [canvasKey, setCanvasKey] = useState(0);
  const [contextStatus, setContextStatus] = useState<
    "ready" | "lost" | "restored"
  >("ready");
  const [webglAvailable] = useState(supportsWebGL);
  const curtainHandles = useRef<Record<string, CurtainHandle | null>>({});
  const { active: isLoadingAssets, progress } = useProgress();

  const selectedProduct = getCurtainProduct(selectedProductId);
  const selectedVariant = variants[selectedProductId] ?? selectedProduct.default_variant;
  const selectedAdjustments =
    adjustments[selectedProductId] ?? createDefaultAdjustments(selectedProduct);
  const failedCount = Object.values(failedProducts).filter(Boolean).length;
  const allModelsResolved =
    readyProductIds.length + failedCount >= products.length;
  const showLoading = isLoadingAssets || !allModelsResolved;

  const handleSelect = useCallback((productId: string) => {
    setSelectedProductId(productId);
  }, []);

  const handleHoverChange = useCallback((productId: string | null) => {
    setHoveredProductId(productId);
  }, []);

  const handleModelReady = useCallback((productId: string) => {
    setReadyProductIds((current) =>
      current.includes(productId) ? current : [...current, productId],
    );
  }, []);

  const handleModelError = useCallback((productId: string) => {
    setFailedProducts((current) => ({ ...current, [productId]: true }));
  }, []);

  const handleContextLost = useCallback(() => {
    setContextStatus("lost");
  }, []);

  const handleContextRestored = useCallback(() => {
    setContextStatus((current) => (current === "lost" ? "restored" : current));
  }, []);

  const recoverCanvas = useCallback(() => {
    setContextStatus("ready");
    setCanvasKey((current) => current + 1);
  }, []);

  const retryProduct = useCallback((productId: string) => {
    const product = getCurtainProduct(productId);
    useGLTF.clear(product.model_file);
    window.setTimeout(() => {
      setFailedProducts((current) => ({ ...current, [productId]: false }));
      setReadyProductIds((current) => current.filter((id) => id !== productId));
      setRetryVersions((current) => ({
        ...current,
        [productId]: (current[productId] ?? 0) + 1,
      }));
    }, 0);
  }, []);

  const setCompatibleColor = (colorId: ColorId) => {
    if (!isCompatibleColor(selectedProduct, colorId)) return;
    setVariants((current) => ({
      ...current,
      [selectedProductId]: {
        ...(current[selectedProductId] ?? selectedProduct.default_variant),
        color_id: colorId,
      },
    }));
    curtainHandles.current[selectedProductId]?.setColor(colorId);
  };

  const setCompatiblePattern = (patternId: PatternId) => {
    if (!isCompatiblePattern(selectedProduct, patternId)) return;
    setVariants((current) => ({
      ...current,
      [selectedProductId]: {
        ...(current[selectedProductId] ?? selectedProduct.default_variant),
        pattern_id: patternId,
      },
    }));
    curtainHandles.current[selectedProductId]?.setPattern(patternId);
  };

  const setCompatibleFabric = (fabricId: FabricId) => {
    if (!isCompatibleFabric(selectedProduct, fabricId)) return;
    setVariants((current) => ({
      ...current,
      [selectedProductId]: {
        ...(current[selectedProductId] ?? selectedProduct.default_variant),
        fabric_id: fabricId,
      },
    }));
    curtainHandles.current[selectedProductId]?.setFabric(fabricId);
  };

  const toggleSelectedCurtain = () => {
    const nextOpen = !(openProducts[selectedProductId] ?? false);
    setOpenProducts((current) => ({
      ...current,
      [selectedProductId]: nextOpen,
    }));
    const handle = curtainHandles.current[selectedProductId];
    if (nextOpen) handle?.open();
    else handle?.close();
  };

  const updateAdjustment = (controlId: CurtainAdjustmentId, value: number) => {
    setAdjustments((current) => ({
      ...current,
      [selectedProductId]: {
        ...(current[selectedProductId] ?? createDefaultAdjustments(selectedProduct)),
        [controlId]: value,
      },
    }));
    curtainHandles.current[selectedProductId]?.adjust(value, controlId);
  };

  useEffect(() => {
    if (!webglAvailable) return;
    const selectedIndex = products.findIndex((product) => product.id === selectedProductId);
    const ordered = [...products]
      .map((product, index) => ({ product, distance: Math.abs(index - selectedIndex) }))
      .sort((left, right) => left.distance - right.distance)
      .map(({ product }) => product.id);
    let cancelled = false;
    let index = 0;
    let timer = window.setTimeout(function mountNext() {
      if (cancelled || index >= ordered.length) return;
      const productId = ordered[index];
      index += 1;
      if (productId) {
        setMountedProductIds((current) => current.includes(productId) ? current : [...current, productId]);
      }
      timer = window.setTimeout(mountNext, 120);
    }, 80);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [products, selectedProductId, webglAvailable]);

  useEffect(() => {
    if (!webglAvailable || isClosing) {
      delete document.documentElement.dataset.storeScene;
      return;
    }
    document.documentElement.dataset.storeScene = "open";
    return () => {
      delete document.documentElement.dataset.storeScene;
    };
  }, [isClosing, webglAvailable]);

  if (!webglAvailable) {
    return (
      <section
        className={`pilot ${isClosing ? "pilot--closing" : ""}`}
        aria-label={strings.showroom}
      >
        <SceneFallback metadata={metadata} />
      </section>
    );
  }

  return (
    <section
      className={`pilot ${isClosing ? "pilot--closing" : ""}`}
      aria-label={strings.showroom}
    >
      <Canvas
        key={canvasKey}
        className="pilot__canvas"
        dpr={[1, 1.75]}
        gl={{
          antialias: true,
          alpha: false,
          powerPreference: "high-performance",
        }}
        camera={{
          position: metadata.camera_pose.position,
          fov: metadata.camera_pose.fov_degrees,
          near: 0.05,
          far: 45,
        }}
        fallback={<SceneFallback metadata={metadata} />}
        onCreated={({ gl, scene }) => {
          gl.toneMapping = ACESFilmicToneMapping;
          gl.toneMappingExposure = metadata.renderer.exposure;
          scene.background = new Color("#17120f");
        }}
      >
        <CameraRig metadata={metadata} />
        <ContextWatcher
          onLost={handleContextLost}
          onRestored={handleContextRestored}
        />
        <StoreEnvironment />
        <OrbitControls
          makeDefault
          target={getCameraTarget()}
          enableDamping
          dampingFactor={0.055}
          rotateSpeed={0.42}
          zoomSpeed={0.65}
          panSpeed={0.42}
          minDistance={4.2}
          maxDistance={9.2}
          minPolarAngle={Math.PI * 0.32}
          maxPolarAngle={Math.PI * 0.58}
          minAzimuthAngle={-0.72}
          maxAzimuthAngle={0.72}
        />
        <group>
          {products.filter((product) => mountedProductIds.includes(product.id)).map((product) => (
            <ModelErrorBoundary
              key={`${product.id}-${retryVersions[product.id] ?? 0}`}
              onError={() => handleModelError(product.id)}
            >
              <CurtainModel
                ref={(handle) => {
                  curtainHandles.current[product.id] = handle;
                }}
                product={product}
                variant={variants[product.id] ?? product.default_variant}
                adjustments={
                  adjustments[product.id] ?? createDefaultAdjustments(product)
                }
                isSelected={selectedProductId === product.id}
                isHovered={hoveredProductId === product.id}
                onSelect={handleSelect}
                onHoverChange={handleHoverChange}
                onReady={handleModelReady}
              />
            </ModelErrorBoundary>
          ))}
        </group>
      </Canvas>

      <Glass variant="clear" className="pilot__header" style={{ borderRadius: 20 }}>
        <button
          className="pilot__back"
          type="button"
          onClick={onBack}
          disabled={isClosing}
        >
          <span aria-hidden="true">→</span>
          {strings.backToFilm}
        </button>
        <div>
          <p className="pilot__eyebrow">{strings.brand}</p>
          <h1>{strings.showroom}</h1>
        </div>
        <p className="pilot__hint">{strings.showroomHint}</p>
      </Glass>

      <Glass
        variant="clear"
        className="pilot__products"
        style={{ borderRadius: 20 }}
      >
        <div className="pilot__product-list" role="list" aria-label={strings.showroom}>
          {products.map((product, index) => {
            const isSelected = selectedProductId === product.id;
            return (
              <button
                key={product.id}
                type="button"
                className={`pilot__product ${isSelected ? "is-selected" : ""}`}
                aria-pressed={isSelected}
                onClick={() => handleSelect(product.id)}
              >
                <span className="pilot__product-number">
                  {toPersianDigits(index + 1)}
                </span>
                <span>
                  <strong>{product.name_fa}</strong>
                  <small>
                    {product.placement.side === "left"
                      ? strings.leftSide
                      : strings.rightSide}
                  </small>
                </span>
              </button>
            );
          })}
        </div>
      </Glass>

      <Glass
        variant="clear"
        className="pilot__controls"
        style={{ borderRadius: 22 }}
      >
        <div className="pilot__control-heading">
          <div>
            <p className="pilot__eyebrow">{strings.settings}</p>
            <h2>{selectedProduct.name_fa}</h2>
          </div>
          <div className="pilot__action-stack">
            <button
              className="pilot__primary"
              type="button"
              onClick={toggleSelectedCurtain}
            >
              {openProducts[selectedProductId]
                ? strings.closeCurtain
                : strings.openCurtain}
            </button>
            {onOpenProduct && (
              <button
                className="pilot__secondary"
                type="button"
                onClick={() => onOpenProduct(selectedProductId)}
              >
                {strings.viewProduct}
              </button>
            )}
          </div>
        </div>

        <fieldset className="pilot__field">
          <legend>{strings.color}</legend>
          <div className="pilot__swatches">
            {curtainColors
              .filter((option) =>
                isCompatibleColor(selectedProduct, option.id),
              )
              .map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={`pilot__swatch ${
                    selectedVariant.color_id === option.id ? "is-selected" : ""
                  }`}
                  style={{ "--swatch": option.hex } as CSSProperties}
                  aria-label={option.nameFa}
                  title={option.nameFa}
                  aria-pressed={selectedVariant.color_id === option.id}
                  onClick={() => setCompatibleColor(option.id)}
                />
              ))}
          </div>
        </fieldset>

        <fieldset className="pilot__field">
          <legend>{strings.pattern}</legend>
          <div className="pilot__chips">
            {curtainPatterns
              .filter((option) =>
                isCompatiblePattern(selectedProduct, option.id),
              )
              .map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={`pilot__chip ${
                    selectedVariant.pattern_id === option.id ? "is-selected" : ""
                  }`}
                  aria-pressed={selectedVariant.pattern_id === option.id}
                  onClick={() => setCompatiblePattern(option.id)}
                >
                  {option.nameFa}
                </button>
              ))}
          </div>
        </fieldset>

        <fieldset className="pilot__field">
          <legend>{strings.fabric}</legend>
          <div className="pilot__fabrics">
            {curtainFabrics
              .filter((option) =>
                isCompatibleFabric(selectedProduct, option.id),
              )
              .map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={`pilot__fabric ${
                    selectedVariant.fabric_id === option.id ? "is-selected" : ""
                  }`}
                  aria-pressed={selectedVariant.fabric_id === option.id}
                  onClick={() => setCompatibleFabric(option.id)}
                >
                  <strong>{option.nameFa}</strong>
                  <small>{option.descriptionFa}</small>
                </button>
              ))}
          </div>
        </fieldset>

        {selectedProduct.animation_mapping.adjust.map((controlId) => {
          const control = getCurtainControl(controlId);
          const value = selectedAdjustments[controlId] ?? control.defaultValue;
          return (
            <label className="pilot__range" key={controlId}>
              <span>
                {control.nameFa}
                <b>{toPersianDigits(Math.round(value * 100))}٪</b>
              </span>
              <input
                type="range"
                min={control.min}
                max={control.max}
                step={control.step}
                value={value}
                onChange={(event) =>
                  updateAdjustment(controlId, Number(event.target.value))
                }
              />
            </label>
          );
        })}
      </Glass>

      {Object.entries(failedProducts)
        .filter(([, failed]) => failed)
        .map(([productId]) => (
          <Glass
            key={`error-${productId}`}
            variant="clear"
            className="pilot__model-error"
            style={{ borderRadius: 18 }}
          >
            <span>{strings.modelError}</span>
            <button type="button" onClick={() => retryProduct(productId)}>
              {strings.retry}
            </button>
          </Glass>
        ))}

      {showLoading && (
        <ModelLoadingOverlay
          readyCount={readyProductIds.length}
          errorCount={failedCount}
          progress={progress}
        />
      )}

      {contextStatus !== "ready" && (
        <ContextRecovery
          isRestored={contextStatus === "restored"}
          onContinue={recoverCanvas}
        />
      )}
    </section>
  );
}
