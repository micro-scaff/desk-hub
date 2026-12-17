import {
  useState
} from "react";
import type {
  JSX
} from "react";
import {
  createPortal
} from "react-dom";

import {
  Pin
} from "lucide-react";

import PinPanel from "./PinPanel";

export default function PinManager({
  compact
}: { compact?: boolean }): JSX.Element {
  const [
    open,
    setOpen
  ] = useState(false);

  return (
    <>
      <button
        type="button"
        className="btn"
        onClick={() => {
          setOpen(true);
        }}
        title="贴图管理">
        <Pin />
        {compact ? "贴图管理" : "贴图"}
      </button>

      {open &&
        createPortal(
            <PinPanel
              close={() => {
                setOpen(false);
              }} />,
            document.body
        )}
    </>
  );
}
