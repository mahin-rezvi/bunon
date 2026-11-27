"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { IconCube } from "@/components/ui/Icons";
import { Drawer } from "@/components/ui/Drawer";
import type { FabricViewerProps } from "./FabricViewer3D";

// three.js is code-split into its own chunk and fetched only after the shopper asks for it.
const FabricViewer3D = dynamic(() => import("./FabricViewer3D"), {
  ssr: false,
  loading: () => <div className="aspect-square animate-pulse bg-ivory-deep sm:aspect-[4/3]" />,
});

function webglAvailable(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return !!(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

type Strings = {
  inspect3d: string; inspect3dNote: string; viewer3dLabel: string; viewer3dDisclaimer: string;
  viewer3dUnsupported: string; viewer3dHelp: string; close3d: string;
  rotateLeft: string; rotateRight: string; zoomIn: string; zoomOut: string;
};

export function FabricViewerLauncher({ textureUrl, finish, strings: s }: { textureUrl: string; finish: FabricViewerProps["finish"]; strings: Strings }) {
  const [open, setOpen] = useState(false);
  const [supported, setSupported] = useState(true);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setSupported(webglAvailable());
          setOpen(true);
        }}
        onPointerEnter={() => void import("./FabricViewer3D")} // warm the chunk on hover intent
        className="group flex w-full items-center gap-4 border border-line bg-paper p-4 text-left transition-colors hover:border-burgundy"
      >
        <IconCube className="size-8 shrink-0 text-burgundy" />
        <span>
          <span className="block font-medium group-hover:text-burgundy">{s.inspect3d}</span>
          <span className="block text-xs text-ink-soft">{s.inspect3dNote}</span>
        </span>
      </button>
      <Drawer open={open} onClose={() => setOpen(false)} title={s.viewer3dLabel} closeLabel={s.close3d} className="w-[min(100vw,44rem)]">
        <div className="space-y-4 p-5">
          {supported && open ? (
            <FabricViewer3D
              textureUrl={textureUrl}
              finish={finish}
              label={s.viewer3dLabel}
              help={s.viewer3dHelp}
              controls={{ rotateLeft: s.rotateLeft, rotateRight: s.rotateRight, zoomIn: s.zoomIn, zoomOut: s.zoomOut }}
            />
          ) : (
            <p className="bg-ivory-deep p-6 text-ink-soft">{s.viewer3dUnsupported}</p>
          )}
          <p className="border-l-2 border-gold pl-4 text-sm text-ink-soft">{s.viewer3dDisclaimer}</p>
        </div>
      </Drawer>
    </>
  );
}
