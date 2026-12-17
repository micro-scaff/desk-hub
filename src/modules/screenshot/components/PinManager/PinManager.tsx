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
  PanelsTopLeft,
  Pin
} from "lucide-react";

import PinPanel from "./PinPanel";

interface IProps {
  compact?: boolean;
  disabled: boolean;
}

export default function PinManager({
  compact, disabled
}: IProps): JSX.Element {
  const [
    open,
    setOpen
  ] = useState(false);

  return (
    <>
      <button
        type="button"
        className={compact ? undefined : "btn"}
        aria-label="贴图管理"
        aria-haspopup="dialog"
        disabled={disabled}
        onClick={() => {
          setOpen(true);
        }}
        title="贴图管理">
        {compact ? <PanelsTopLeft /> : <Pin />}

        <span>
          {compact ? "贴图管理" : "贴图"}
        </span>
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
