import type {
  TDrawingTool,
  TAnnotation
} from "../utils/drawing";
import type IInk from "../utils/drawing/IInk";
import type IPreferences from "../utils/palette/IPreferences";
import type usePolyline from "../hooks/usePolyline";

interface IToolPickerProps {
  polyline: ReturnType<typeof usePolyline>;
  tool: TDrawingTool;
  setTool: (tool: TDrawingTool) => void;
  setNotice: (message: string) => void;
  kind: TDrawingTool | "watermark";
  ink: IInk;
  change: (patch: Partial<IInk>) => void;
  prefs: IPreferences;
  savePrefs: (patch: Partial<IPreferences>) => void;
  marks: TAnnotation[];
  objects: TAnnotation[];
  choose: (ids: string[]) => void;
  replace: (marks: TAnnotation[]) => void;
  commit: (mark: TAnnotation) => void;
  duplicate: () => void;
  remove: () => void;
}

export type { IToolPickerProps as default };
