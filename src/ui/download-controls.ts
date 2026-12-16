import { choices } from "../domain/downloads";
import type { VideoMetadata } from "../domain/video";

export function downloadControls(movie: VideoMetadata, start: (key: string) => Promise<void>) {
  const options = [...choices(movie)];
  const form = document.createElement("form");
  form.className = "export-controls";
  const group = document.createElement("div");
  group.className = "settings-group";
  const row = document.createElement("div");
  row.className = "setting-row";
  row.textContent = "Format";
  const formats = document.createElement("fieldset");
  formats.className = "format-options";
  formats.setAttribute("aria-label", "Format");
  row.append(formats);
  const quality = document.createElement("label");
  quality.className = "setting-row language-field";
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
    submit.textContent = option ? `Pobierz ${option.plan.output.toUpperCase()}` : "Pobierz";
    submit.disabled = !option;
    error.hidden = true;
  }
  select.onchange = update;
  for (const format of ["mp4", "mkv", "mp3"]) {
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
      caption.textContent = format === "mp3" ? "Bitrate" : "Jakość";
      select.replaceChildren(
        ...items.map(
          ([key, item]) => new Option(item.label.replace(format.toUpperCase(), "").trim(), key),
        ),
      );
      const preferred = items.find(([, item]) => /^720p/.test(item.label));
      if (preferred) select.value = preferred[0];
      update();
    }
    input.onchange = choose;
    if (formats.childElementCount === 1) {
      input.checked = true;
      choose();
    }
  }
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (submit.disabled) return;
    formats.disabled = select.disabled = submit.disabled = true;
    const title = submit.textContent;
    submit.textContent = "Rozpoczynanie…";
    error.hidden = true;
    try {
      await start(select.value);
    } catch (reason) {
      error.hidden = false;
      error.textContent =
        reason instanceof Error ? reason.message : "Nie udało się rozpocząć pobierania.";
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
