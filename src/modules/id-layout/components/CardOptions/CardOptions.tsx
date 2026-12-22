import type {
  ReactElement
} from "react";

import t from "@/i18";

interface IProps {
  purpose: string;
  update: (value: string) => void;
}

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
