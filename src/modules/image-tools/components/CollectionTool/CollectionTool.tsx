import type {
  ReactElement
} from "react";

import {
  Download
} from "lucide-react";

import {
  ImageWorkspace,
  ImagePanel
} from "@/shared/components";

import {
  useComposition
} from "../../hooks";
import type {
  ITool
} from "../../types";
import BatchOptions from "../BatchOptions/BatchOptions";
import CardOptions from "../CardOptions/CardOptions";
import Gallery from "../Gallery/Gallery";
import ImageList from "../ImageList/ImageList";
import StitchOptions from "../StitchOptions/StitchOptions";
import styles from "../../image-tools.module.css";

export default function CollectionTool(props: ITool): ReactElement {
  const {
    batch,
    card,
    editing,
    setEditing,
    mark,
    setMark,
    purpose,
    setPurpose,
    options,
    setOptions,
    queue,
    result,
    output,
    disabled,
    ready
  } = useComposition(props);

  const {
    items
  } = queue;

  const {
    canvas
  } = result;

  const title = batch ? "批量加水印" : (card ? "身份证排版" : "图片拼接");

  const hint = card ? "先选正面，再选背面，支持调整顺序" : "可多次添加 PNG、JPG 或 WebP 图片";

  const format = card ? "PDF" : (batch && items.length > 1 ? "ZIP" : "PNG");

  const detail = canvas ? `${canvas.width} × ${canvas.height} px` : "";

  return (
    <ImageWorkspace
      title={title}
      sidebar
      error={queue.error || result.error || output.error}
      status={(
        <span role="status">
          {queue.loading ? "正在添加…" : (output.saved ? "已保存" : detail)}
        </span>
      )}
      action={(
        <button
          className="btn primary"
          disabled={!ready || disabled}
          onClick={output.save}>
          <Download />
          {output.saving ? "正在导出…" : `导出 ${format}`}
        </button>
      )}>
      <Gallery
        queue={queue}
        canvas={canvas}
        disabled={disabled}
        hint={hint}
        busy={result.busy} />

      <ImagePanel title={batch ? "统一水印" : (card ? "正反面排版" : "拼接设置")}>
        <fieldset
          className={styles.group}
          disabled={disabled}>
          {batch ? (
            <BatchOptions
              active={props.active}
              canvas={canvas}
              mark={mark}
              editing={editing}
              open={() => {
                setEditing(true);
              }}
              close={next => {
                if (next) {
                  setMark(next);
                }

                setEditing(false);
              }} />
          ) : (card ? (
            <CardOptions
              purpose={purpose}
              update={setPurpose} />
          ) : (
            <StitchOptions
              options={options}
              update={setOptions} />
          ))}

          <h2>
            {`图片列表 · ${items.length}`}
          </h2>

          {items.length > 0 ? (
            <ImageList
              queue={queue}
              cards={card}
              preview={batch} />
          ) : (
            <p>
              {card ? "需要两张证件图片" : "添加后可在这里调整顺序"}
            </p>
          )}
        </fieldset>
      </ImagePanel>
    </ImageWorkspace>
  );
}
