import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
} from "react";
import { useThree, type ThreeEvent } from "@react-three/fiber";
import { useAnimations, useGLTF } from "@react-three/drei";
import {
  CanvasTexture,
  DoubleSide,
  LoopOnce,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  type AnimationAction,
  type Group,
  type Mesh,
  type Texture,
  type WebGLRenderer,
} from "three";
import { KTX2Loader, type GLTFLoader } from "three-stdlib";
import {
  getCurtainColor,
  getCurtainFabric,
  getCurtainPattern,
} from "../data/curtain-options";
import type {
  ColorId,
  CurtainAdjustmentId,
  CurtainHandle,
  CurtainPatternOption,
  CurtainProduct,
  CurtainVariant,
  FabricId,
  PatternId,
} from "../types/curtain";

const ktx2Loaders = new WeakMap<WebGLRenderer, KTX2Loader>();

function getKtx2Loader(renderer: WebGLRenderer): KTX2Loader {
  const existing = ktx2Loaders.get(renderer);
  if (existing) return existing;

  const loader = new KTX2Loader()
    .setTranscoderPath("/basis/")
    .setWorkerLimit(2)
    .detectSupport(renderer);
  ktx2Loaders.set(renderer, loader);
  return loader;
}

function drawPattern(
  context: CanvasRenderingContext2D,
  pattern: CurtainPatternOption,
): void {
  context.fillStyle = "#f7f7f5";
  context.fillRect(0, 0, 128, 128);
  context.lineCap = "round";

  if (pattern.kind === "solid") return;

  if (pattern.kind === "linen") {
    context.strokeStyle = "rgba(80, 80, 76, 0.16)";
    context.lineWidth = 1;
    for (let index = 0; index < 32; index += 1) {
      const offset = index * 4;
      context.beginPath();
      context.moveTo(offset, 0);
      context.lineTo(offset - 18, 128);
      context.stroke();
      context.beginPath();
      context.moveTo(0, offset);
      context.lineTo(128, offset + 12);
      context.stroke();
    }
    return;
  }

  if (pattern.kind === "velvet") {
    const gradient = context.createLinearGradient(0, 0, 128, 128);
    gradient.addColorStop(0, "#d8d8d5");
    gradient.addColorStop(0.5, "#fafaf8");
    gradient.addColorStop(1, "#c9c9c5");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 128, 128);
    return;
  }

  if (pattern.kind === "geometric") {
    context.strokeStyle = "rgba(70, 72, 70, 0.22)";
    context.lineWidth = 3;
    for (let x = -128; x < 256; x += 32) {
      context.beginPath();
      context.moveTo(x, 0);
      context.lineTo(x + 128, 128);
      context.stroke();
      context.beginPath();
      context.moveTo(x + 128, 0);
      context.lineTo(x, 128);
      context.stroke();
    }
    return;
  }

  if (pattern.kind === "floral") {
    for (let y = 16; y < 128; y += 32) {
      for (let x = 16; x < 128; x += 32) {
        context.fillStyle = "rgba(115, 105, 125, 0.18)";
        for (let petal = 0; petal < 5; petal += 1) {
          const angle = (petal / 5) * Math.PI * 2;
          context.beginPath();
          context.ellipse(
            x + Math.cos(angle) * 6,
            y + Math.sin(angle) * 6,
            4,
            8,
            angle,
            0,
            Math.PI * 2,
          );
          context.fill();
        }
        context.fillStyle = "rgba(95, 88, 72, 0.22)";
        context.beginPath();
        context.arc(x, y, 3, 0, Math.PI * 2);
        context.fill();
      }
    }
    return;
  }

  if (pattern.kind === "stripe") {
    context.fillStyle = "rgba(70, 72, 72, 0.18)";
    for (let x = 0; x < 128; x += 16) {
      context.fillRect(x, 0, 7, 128);
    }
    return;
  }

  if (pattern.kind === "landscape") {
    const sky = context.createLinearGradient(0, 0, 0, 128);
    sky.addColorStop(0, "#dfe6e5");
    sky.addColorStop(1, "#b8c6bd");
    context.fillStyle = sky;
    context.fillRect(0, 0, 128, 128);
    context.fillStyle = "rgba(75, 92, 76, 0.22)";
    context.beginPath();
    context.moveTo(0, 102);
    context.bezierCurveTo(28, 62, 52, 116, 78, 74);
    context.bezierCurveTo(98, 44, 112, 90, 128, 62);
    context.lineTo(128, 128);
    context.lineTo(0, 128);
    context.closePath();
    context.fill();
    return;
  }

  context.strokeStyle = "rgba(88, 73, 48, 0.18)";
  context.lineWidth = 2;
  for (let y = 16; y < 128; y += 32) {
    for (let x = 16; x < 128; x += 32) {
      context.beginPath();
      context.arc(x, y, 10, 0, Math.PI * 2);
      context.stroke();
      context.beginPath();
      context.moveTo(x - 14, y);
      context.quadraticCurveTo(x, y - 14, x + 14, y);
      context.quadraticCurveTo(x, y + 14, x - 14, y);
      context.stroke();
    }
  }
}

function createPatternTexture(pattern: CurtainPatternOption): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D is unavailable");

  drawPattern(context, pattern);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(pattern.repeat[0], pattern.repeat[1]);
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

function cloneMaterial(material: MeshStandardMaterial): MeshStandardMaterial {
  const clone = material.clone();
  clone.side = DoubleSide;
  return clone;
}

function clamp(value: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, value));
}

export interface CurtainModelProps {
  product: CurtainProduct;
  variant: CurtainVariant;
  adjustments: Record<string, number>;
  isSelected: boolean;
  isHovered: boolean;
  onSelect: (productId: string) => void;
  onHoverChange: (productId: string | null) => void;
  onReady: (productId: string) => void;
  placement?: "store" | "preview";
}

export const CurtainModel = forwardRef<CurtainHandle, CurtainModelProps>(
  function CurtainModel(
    {
      product,
      variant,
      adjustments,
      isSelected,
      isHovered,
      onSelect,
      onHoverChange,
      onReady,
      placement = "store",
    },
    forwardedRef,
  ) {
    const renderer = useThree((state) => state.gl);
    const groupRef = useRef<Group>(null);
    const pointerStartRef = useRef<[number, number] | null>(null);
    const generatedTextureRef = useRef<Texture | null>(null);
    const variantRef = useRef<CurtainVariant>({ ...variant });
    const ktx2Loader = useMemo(() => getKtx2Loader(renderer), [renderer]);
    const extendLoader = useMemo(
      () => (loader: GLTFLoader) => {
        loader.setKTX2Loader(ktx2Loader);
      },
      [ktx2Loader],
    );
    const gltf = useGLTF(product.model_file, false, true, extendLoader);
    const clonedScene = useMemo(() => gltf.scene.clone(true), [gltf.scene]);
    const materials = useMemo(() => {
      const main: MeshStandardMaterial[] = [];
      const lining: MeshStandardMaterial[] = [];
      const hardware: MeshStandardMaterial[] = [];

      clonedScene.traverse((object) => {
        if (!(object as Mesh).isMesh) return;
        const mesh = object as Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const sourceMaterials = Array.isArray(mesh.material)
          ? mesh.material
          : [mesh.material];
        const clonedMaterials = sourceMaterials.map((source) => {
          if (!(source instanceof MeshStandardMaterial)) return source;
          const cloned = cloneMaterial(source);
          if (cloned.name === product.materials.main) main.push(cloned);
          if (cloned.name === product.materials.lining) lining.push(cloned);
          if (cloned.name === product.materials.hardware) hardware.push(cloned);
          return cloned;
        });
        mesh.material = Array.isArray(mesh.material)
          ? clonedMaterials
          : clonedMaterials[0] ?? mesh.material;
      });

      return { main, lining, hardware };
    }, [clonedScene, product.materials]);
    const { actions, mixer } = useAnimations(gltf.animations, groupRef);

    const applyColor = (colorId: ColorId) => {
      const color = getCurtainColor(colorId);
      materials.main.forEach((material) => material.color.set(color.hex));
    };

    const applyPattern = (patternId: PatternId) => {
      const pattern = getCurtainPattern(patternId);
      const texture = createPatternTexture(pattern);
      generatedTextureRef.current?.dispose();
      generatedTextureRef.current = texture;
      materials.main.forEach((material) => {
        material.map = texture;
        material.needsUpdate = true;
      });
    };

    const applyFabric = (fabricId: FabricId) => {
      const fabric = getCurtainFabric(fabricId);
      [...materials.main, ...materials.lining].forEach((material, index) => {
        const isLining = index >= materials.main.length;
        material.roughness = fabric.roughness;
        material.opacity = isLining
          ? Math.max(0.35, fabric.opacity - 0.12)
          : fabric.opacity;
        material.transparent = fabric.transparent || material.opacity < 1;
        material.depthWrite = !material.transparent;
        material.normalScale.setScalar(
          fabric.normalScale * (isLining ? 0.65 : 1),
        );
        material.needsUpdate = true;
      });
    };

    const adjust = (value: number, controlId: CurtainAdjustmentId) => {
      const action = actions[controlId] as AnimationAction | undefined;
      const clip = gltf.animations.find((candidate) => candidate.name === controlId);
      if (!action || !clip) return;

      action.reset();
      action.setLoop(LoopOnce, 1);
      action.clampWhenFinished = true;
      action.play();
      action.paused = true;
      action.time = clamp(value) * clip.duration;
      mixer.update(0);
    };

    useImperativeHandle(
      forwardedRef,
      () => ({
        open: () => {
          const action = actions[product.animation_mapping.open] as
            | AnimationAction
            | undefined;
          if (!action || (action.isRunning() && action.timeScale > 0)) return;
          action.reset();
          action.setLoop(LoopOnce, 1);
          action.clampWhenFinished = true;
          action.paused = false;
          action.timeScale = 1;
          action.play();
        },
        close: () => {
          const action = actions[product.animation_mapping.open] as
            | AnimationAction
            | undefined;
          if (!action || action.time <= 0) return;
          action.setLoop(LoopOnce, 1);
          action.clampWhenFinished = true;
          action.paused = false;
          action.timeScale = -1;
          action.play();
        },
        setColor: (colorId) => {
          variantRef.current.color_id = colorId;
          applyColor(colorId);
        },
        setPattern: (patternId) => {
          variantRef.current.pattern_id = patternId;
          applyPattern(patternId);
        },
        setFabric: (fabricId) => {
          variantRef.current.fabric_id = fabricId;
          applyFabric(fabricId);
        },
        adjust,
      }),
      [actions, materials, mixer, product.animation_mapping.open],
    );

    useEffect(() => {
      variantRef.current = { ...variant };
      applyColor(variant.color_id);
      applyPattern(variant.pattern_id);
      applyFabric(variant.fabric_id);
    }, [materials, variant]);

    useEffect(() => {
      product.animation_mapping.adjust.forEach((controlId) => {
        adjust(adjustments[controlId] ?? 0.5, controlId);
      });
    }, [adjustments, product.animation_mapping.adjust]);

    useEffect(() => onReady(product.id), [onReady, product.id]);

    useEffect(
      () => () => {
        generatedTextureRef.current?.dispose();
      },
      [],
    );

    return (
      <group
        ref={groupRef}
        position={
          placement === "preview"
            ? [0, 0, 0]
            : [
                product.placement.position[0],
                product.placement.position[1],
                -product.placement.position[2],
              ]
        }
        rotation-y={
          placement === "preview"
            ? 0
            : (product.placement.rotation_y_degrees * Math.PI) / 180
        }
        onPointerDown={(event: ThreeEvent<PointerEvent>) => {
          event.stopPropagation();
          pointerStartRef.current = [event.clientX, event.clientY];
        }}
        onPointerUp={(event: ThreeEvent<PointerEvent>) => {
          event.stopPropagation();
          const start = pointerStartRef.current;
          pointerStartRef.current = null;
          if (!start) return;
          const distance = Math.hypot(event.clientX - start[0], event.clientY - start[1]);
          if (distance <= 10) onSelect(product.id);
        }}
        onPointerOver={(event: ThreeEvent<PointerEvent>) => {
          event.stopPropagation();
          onHoverChange(product.id);
        }}
        onPointerOut={() => onHoverChange(null)}
      >
        <primitive object={clonedScene} />
        <mesh
          position={[0, product.dimensions_m.height / 2, -0.035]}
          raycast={() => null}
          visible={isSelected || isHovered}
        >
          <planeGeometry
            args={[
              product.dimensions_m.width + 0.12,
              product.dimensions_m.height + 0.12,
            ]}
          />
          <meshBasicMaterial
            color={isSelected ? "#d7b56d" : "#f4efe7"}
            transparent
            opacity={isSelected ? 0.16 : 0.08}
            depthWrite={false}
          />
        </mesh>
      </group>
    );
  },
);
