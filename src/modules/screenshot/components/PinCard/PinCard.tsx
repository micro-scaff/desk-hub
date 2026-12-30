import {
  useState
} from "react";
import type {
  JSX
} from "react";

import t from "@/i18";
import {
  describeError
} from "@/shared/utils/image";

import type IPinCard from "../../types/IPinCard";
import PinColor from "./PinColor";
import styles from "./PinCard.module.css";

interface IProps {
  card: IPinCard;
  notice: (value: string) => void;
}

/**
 * 按卡片类型展示并编辑文本或颜色贴图。
 * @param props 卡片内容与操作反馈。
 * @param props.card 当前贴图的类型和文字值。
 * @param props.notice 显示操作结果或错误提示。
 * @returns 可直接编辑的贴图卡片。
 */
export default function PinCard({
  card, notice
}: IProps): JSX.Element {
  const {
    kind, text
  } = card;

  const [
    draft,
    setDraft
  ] = useState(text);

  function update(value: string): void {
    void window.deskHub.pin.
        change({
          kind: "card",
          text: value
        }).
        catch(error => {
          notice(describeError(error));
        });
  }

  return (
    <div className={styles.card}>
      <strong>
        {kind === "color" ? t("screenshot:color") : (t((kind === "file") ? "screenshot:file" : "screenshot:text"))}
      </strong>

      {kind === "text" && (
        <textarea
          aria-label={t("screenshot:textCard")}
          value={draft}
          maxLength={20_000}
          onChange={event => {
            const {
              value
            } = event.target;

            setDraft(value);

            if (value) {
              update(value);
            }
          }}
          onBlur={() => {
            if (!draft) {
              setDraft(text);
            }
          }} />
      )}

      {kind === "file" && (
        <p data-control="true">
          {text}
        </p>
      )}

      {kind === "color" && (
        <PinColor
          value={text}
          update={update}
          notice={notice} />
      )}
    </div>
  );
}
