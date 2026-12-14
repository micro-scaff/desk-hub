import {
  toolIds,
  toolNames
} from "@/shared/contracts/tools";

import type {
  ISettings
} from "../../schema";
import settings from "../../Settings.module.css";

interface IToolSettingsProps {
  enabled: ISettings["enabled"];
  busy: boolean;
  onChange: (value: Pick<ISettings, "enabled">) => Promise<void>;
}

export default function ToolSettings({
  enabled, busy, onChange
}: IToolSettingsProps): React.JSX.Element {
  return (
    <section>
      <h2>工具管理</h2>

      <div className={settings.group}>
        {toolIds.map(id => {
          return (
            <label
              key={id}
              className={settings.row}>
              {toolNames[id]}

              <input
                type="checkbox"
                role="switch"
                disabled={busy}
                checked={enabled[id]}
                onChange={event => {
                  return onChange({
                    enabled: {
                      ...enabled,
                      [id]: event.currentTarget.checked
                    }
                  });
                }} />
            </label>
          );
        })}
      </div>
    </section>
  );
}
