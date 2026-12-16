import { useState } from "react";
import { destination } from "../domain/destination";
import { folder } from "../domain/files";
import { preference } from "../domain/selection";
import type { ExtensionSettings } from "../domain/settings";
import { id } from "../domain/video";
import { t } from "../i18n/messages";
import { Select, Toggle } from "./fields";
export function FileSettings({
  settings,
  update,
}: {
  settings: ExtensionSettings;
  update: (patch: Partial<ExtensionSettings>) => void;
}) {
  const [draft, setDraft] = useState(settings.dlFolder);
  const path = draft.trim().replaceAll("\\", "/");
  const valid = path === folder(path);
  const { format, quality, bitrate } = preference(settings);
  const example = destination(
    { id: id.parse("aqz-KE-bpKQ"), title: "Big Buck Bunny", channel: "Blender" },
    format,
    format === "mp3" ? `${bitrate} kbps` : quality === "best" ? "2160p" : `${quality}p`,
    { ...settings, dlFolder: path },
  );
  return (
    <>
      <div className="settings-group">
        <label className="setting-row stacked">
          {t("folder")}
          <input
            type="text"
            value={draft}
            aria-invalid={!valid}
            aria-describedby="folder-note"
            placeholder="YouTube"
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
            }}
            onBlur={() => {
              if (valid && path !== settings.dlFolder) update({ dlFolder: path });
            }}
          />
          <small id="folder-note" className={valid ? "" : "error-message"}>
            {t(valid ? "folderHint" : "invalidFolder")}
          </small>
        </label>
        <Select
          label={t("naming")}
          value={settings.naming}
          options={[
            ["title", t("title")],
            ["quality", t("withQuality")],
            ["channel", t("withChannel")],
            ["id", t("withId")],
          ]}
          change={(naming) => update({ naming })}
        />
        <Select
          label={t("grouping")}
          value={settings.grouping}
          options={[
            ["none", t("none")],
            ["format", t("byFormat")],
            ["channel", t("byChannel")],
            ["type", t("byType")],
          ]}
          change={(grouping) => update({ grouping })}
        />
        <Toggle
          label={t("askSave")}
          checked={settings.askSave}
          change={(askSave) => update({ askSave })}
        />
      </div>
      {valid && (
        <p className="status-message preview" aria-live="polite">
          {t("preview")}
          <br />
          {[t("downloadsFolder"), example.directory, example.name].filter(Boolean).join(" / ")}
        </p>
      )}
    </>
  );
}
