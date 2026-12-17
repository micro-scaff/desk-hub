import {
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  Pin
} from "lucide-react";

import PinPanel from "./PinPanel";

export default function PinManager(): JSX.Element {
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
        贴图
      </button>

      {open && (
        <PinPanel
          close={() => {
            setOpen(false);
          }} />
      )}
    </>
  );
}
