import {
  toolGroups,
  toolNames
} from "@/shared/contracts/tools";

import type {
  ISettings
} from "../../schema";
import settings from "../../Settings.module.css";
import styles from "./ToolSettings.module.css";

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

      {toolGroups.map(({
        label, ids
      }) => {
        return (
          <div
            key={label}
            className={`${settings.group} ${styles.section}`}>
            <h3>
              {label}
            </h3>

            {ids.map(id => {
              return (
                <label
                  key={id}
                  className={styles.option}>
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
        );
      })}
    </section>
  );
}
