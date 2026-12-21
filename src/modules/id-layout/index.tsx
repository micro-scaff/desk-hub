import {
  useCallback,
  useState
} from "react";

import {
  RotateCw
} from "lucide-react";

import {
  ImageCollection
} from "@/shared/components";
import {
  toolNames
} from "@/shared/contracts/tools";
import useComposition from "@/shared/hooks/useComposition";
import {
  canvasPage
} from "@/shared/utils/image";
import type {
  IAsset
} from "@/shared/utils/image";

import CardOptions from "./components/CardOptions/CardOptions";
import cards from "./utils/cards";

async function write(canvas: HTMLCanvasElement): Promise<boolean> {
  return window.deskHub.saveFile(await canvasPage(canvas, 210, 297), "身份证排版.pdf");
}

export default function IdLayout({
  active
}: { active: boolean }): React.JSX.Element {
  const [
    purpose,
    setPurpose
  ] = useState("");

  const [
    rotations,
    setRotations
  ] = useState<Record<string, number>>({});

  const render = useCallback((items: IAsset[], signal: AbortSignal) => {
    return cards(items, purpose, rotations, signal);
  }, [
    purpose,
    rotations
  ]);

  const job = useComposition({
    active,
    limit: 2,
    render,
    write
  });

  const {
    items
  } = job.queue;

  // 旋转角度跟随原图，调整正反面顺序后仍保持用户选择。
  function rotate(id: string): void {
    const next: Record<string, number> = {};

    for (const item of items) {
      const turns = rotations[item.id] ?? 0;

      next[item.id] = item.id === id ? (turns + 1) % 4 : turns;
    }

    setRotations(next);
  }

  return (
    <ImageCollection
      job={job}
      title={toolNames["id-layout"]}
      panel="正反面排版"
      format="PDF"
      ready={items.length === 2}
      hint="先选正面，再选背面，支持调整顺序"
      empty="需要两张证件图片"
      list={{
        label: index => {
          return index === 0 ? "正面" : "背面";
        },
        action: (id, label) => {
          return (
            <button
              type="button"
              title="顺时针旋转"
              aria-label={`旋转${label}`}
              onClick={() => {
                rotate(id);
              }}>
              <RotateCw />
            </button>
          );
        }
      }}>
      <CardOptions
        purpose={purpose}
        update={setPurpose} />
    </ImageCollection>
  );
}
