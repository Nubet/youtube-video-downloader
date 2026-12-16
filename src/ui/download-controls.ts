import { choices } from "../domain/downloads";
import { preference, preferredKey } from "../domain/selection";
import { type ExtensionSettings, formats as outputs } from "../domain/settings";
import type { VideoMetadata } from "../domain/video";
import { t } from "../i18n/messages";

export function downloadControls(
  movie: VideoMetadata,
  settings: ExtensionSettings,
  start: (key: string) => Promise<void>,
) {
  const options = [...choices(movie)];
  const form = document.createElement("form");
  form.className = "export-controls";
  const group = document.createElement("div");
  group.className = "settings-group";
  const row = document.createElement("div");
  row.className = "setting-row";
  row.textContent = t("format");
  const formats = document.createElement("fieldset");
  formats.className = "format-options";
  formats.setAttribute("aria-label", t("format"));
  row.append(formats);
  const quality = document.createElement("label");
  quality.className = "setting-row select-field";
  const caption = document.createElement("span");
  const select = document.createElement("select");
  quality.append(caption, select);
  const submit = document.createElement("button");
  submit.className = "download-button";
  const error = document.createElement("p");
  error.className = "error-message";
  error.setAttribute("role", "alert");
  error.hidden = true;
  function update() {
    const option = options.find(([key]) => key === select.value)?.[1];
    submit.textContent = option
      ? t("downloadFormat", option.plan.output.toUpperCase())
      : t("download");
    submit.disabled = !option;
    error.hidden = true;
  }
  select.onchange = update;
  const initial = preference(settings).format;
  for (const format of outputs) {
    const items = options.filter(([, item]) => item.plan.output === format);
    if (!items.length) continue;
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "radio";
    input.name = "format";
    input.value = format;
    const name = document.createElement("span");
    name.textContent = format.toUpperCase();
    label.append(input, name);
    formats.append(label);
    function choose() {
      caption.textContent = format === "mp3" ? t("bitrate") : t("quality");
      select.replaceChildren(
        ...items.map(
          ([key, item]) => new Option(item.label.replace(format.toUpperCase(), "").trim(), key),
        ),
      );
      const preferred = preferredKey(movie, settings, format);
      if (preferred) select.value = preferred;
      update();
    }
    input.onchange = choose;
    if (formats.childElementCount === 1 || format === initial) {
      input.checked = true;
      choose();
    }
  }
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (submit.disabled) return;
    formats.disabled = select.disabled = submit.disabled = true;
    const title = submit.textContent;
    submit.textContent = t("starting");
    error.hidden = true;
    try {
      await start(select.value);
    } catch {
      error.hidden = false;
      error.textContent = t("startFailed");
    } finally {
      formats.disabled = select.disabled = false;
      submit.disabled = false;
      submit.textContent = title;
    }
  };
  group.append(row, quality);
  form.append(group, submit, error);
  return form;
}
