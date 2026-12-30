import type {
  ReactElement
} from "react";

import t from "@/i18";

interface IProps {
  purpose: string;
  update: (value: string) => void;
}

/**
 * 编辑印在证件正反面上的用途说明。
 * @param props 用途水印的编辑状态。
 * @param props.purpose 当前用途文字，留空时不加水印。
 * @param props.update 接收修改后的用途文字。
 * @returns 排版提示和用途输入框。
 */
export default function CardOptions({
  purpose, update
}: IProps): ReactElement {
  return (
    <>
      <p>
        {t("id-layout:placeTwoPhotosInOrderOnOneA4")}
      </p>

      <label>
        <span>
          {t("id-layout:purposeWatermarkOptional")}
        </span>

        <input
          type="text"
          maxLength={32}
          value={purpose}
          placeholder={t("id-layout:eGForEmploymentRegistrationOnly")}
          onChange={event => {
            update(event.target.value);
          }} />
      </label>

      <p>
        {t("id-layout:theCardFrameIs85654Mm")}
      </p>
    </>
  );
}
