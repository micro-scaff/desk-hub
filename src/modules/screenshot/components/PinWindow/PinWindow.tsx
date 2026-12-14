import {
  useEffect,
  useRef,
  useState
} from "react";
import type {
  JSX
} from "react";

import PinToolbar from "../PinToolbar/PinToolbar";
import {
  usePinCommands,
  usePinGestures
} from "../../hooks";
import styles from "./PinWindow.module.css";

/** 独立贴图窗口只接收自己的图片。初次显示时工具条即可操作。 */
export default function PinWindow(): JSX.Element {
  const rootRef = useRef<HTMLDivElement>(null);

  const [
    image,
    setImage
  ] = useState<{
    blob: Blob;
    url: string;
  }>();

  const {
    notice, pinned, run
  } = usePinCommands(image?.blob);

  usePinGestures(rootRef, run);

  const {
    pin
  } = window.deskHub;

  useEffect(() => {
    let disposed = false;

    let url: string | undefined;

    void pin.
        image().
        then(png => {
          if (disposed) {
            return;
          }

          const blob = new Blob([
            new Uint8Array(png)
          ], {
            type: "image/png"
          });

          url = URL.createObjectURL(blob);
          setImage({
            blob,
            url
          });
        }).
        catch(() => {
          if (!disposed) {
            pin.ready(false);
          }
        });

    return () => {
      disposed = true;

      if (url) {
        URL.revokeObjectURL(url);
      }
    };
  }, [
    pin
  ]);

  return (
    <div
      ref={rootRef}
      className={styles.frame}
      aria-label="桌面贴图"
      onDoubleClick={event => {
        if (!(event.target as HTMLElement).closest("button")) {
          pin.close();
        }
      }}>
      {image && (
        <img
          src={image.url}
          alt="桌面贴图"
          draggable={false}
          onLoad={() => {
            pin.ready(true);
          }}
          onError={() => {
            pin.ready(false);
          }} />
      )}

      <PinToolbar
        pinned={pinned}
        run={run} />

      {notice && (
        <span
          role="status"
          className={styles.notice}>
          {notice}
        </span>
      )}
    </div>
  );
}
