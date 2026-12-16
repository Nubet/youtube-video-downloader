const darkPalette = `--bg: #000;
    --surface: #1c1c1e;
    --text: #fff;
    --muted: #98989d;
    --border: #38383a;
    --control: #39393d;
    --control-hover: #48484a;
    --blue: #3ea6ff;
    --primary: #ff453a;
    --primary-hover: #ff6961;
    --primary-text: #000;
    --error-bg: #3c1414;
    --error-text: #ff8a80;`;
export const theme = `:root, :host {
  color-scheme: light dark;
  font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  font-synthesis: none;
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
  --bg: #f2f2f7;
  --surface: #fff;
  --text: #000;
  --muted: #636366;
  --border: #e5e5ea;
  --control: #e9e9eb;
  --control-hover: #d1d1d6;
  --blue: #065fd4;
  --primary: #d70000;
  --primary-hover: #b50000;
  --primary-text: #fff;
  --error-bg: #ffebee;
  --error-text: #c62828;
}
body {background:var(--bg);color:var(--text)}

* {
  box-sizing: border-box;
}

body {
  width: 360px;
  max-width: 100%;
  margin: 0;
}

.popup {
  padding: 16px;
}

.popup-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--border);
}

h1 {
  margin: 0;
  font-size: 18px;
  font-weight: 650;
  letter-spacing: -0.4px;
}

button,
select {
  font: inherit;
}

button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 8px;
  cursor: pointer;
}

button:disabled,
fieldset:disabled,
.toggle:has(:disabled) {
  opacity: 0.45;
  cursor: default;
}

:focus-visible {
  outline: 2px solid var(--blue);
  outline-offset: 3px;
}

.icon-button {
  width: 32px;
  flex: 0 0 32px;
  height: 32px;
  background: transparent;
  color: var(--muted);
}

.icon-button:hover:not(:disabled) {
  background: var(--control);
  color: var(--text);
}

.video-title {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  overflow-wrap: anywhere;
  margin: 16px 2px;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.5;
}

.empty-state {
  margin: 0;
  padding: 28px 8px;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.6;
  text-align: center;
}

.export-controls {
  display: grid;
  gap: 14px;
  font-size: 14px;
}

.settings-group {
  border-radius: 12px;
  background: var(--surface);
}

.setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 58px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--border);
}

.setting-row:last-child {
  border-bottom: 0;
}

.select-field select, input[type=text] {
  width: 200px;
  min-width: 0;
  padding: 7px 8px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--bg);
  color: var(--text);
  font-size: 13px;
  text-overflow: ellipsis;
  cursor: pointer;
}

.format-options {
  display: flex;
  flex: 0 0 176px;
  gap: 2px;
  margin: 0;
  padding: 3px;
  border: 0;
  border-radius: 8px;
  background: var(--bg);
}

.format-options label {
  position: relative;
  flex: 1;
  cursor: pointer;
}

.format-options input,
.toggle input {
  position: absolute;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: inherit;
}

.format-options span {
  display: block;
  padding: 6px 0;
  border-radius: 5px;
  color: var(--muted);
  font-size: 12px;
  font-weight: 600;
  text-align: center;
}

.format-options :checked + span {
  background: var(--surface);
  color: var(--text);
  box-shadow: 0 1px 3px #00000014;
}

.format-options :focus-visible + span,
.toggle :focus-visible + .toggle-track {
  outline: 2px solid var(--blue);
  outline-offset: 3px;
}

.toggle {
  position: relative;
  flex: 0 0 40px;
  height: 24px;
}

.toggle-track {
  display: block;
  height: 100%;
  border-radius: 24px;
  background: var(--control);
  pointer-events: none;
}

.toggle-track::before {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 1px 3px #0003;
  content: '';
}

.toggle :checked + .toggle-track {
  background: var(--blue);
}

.toggle :checked + .toggle-track::before {
  transform: translateX(16px);
}

.export-actions {
  display: grid;
  grid-template-columns: 1fr;
  gap: 8px;
}

.export-actions button {
  min-height: 40px;
  padding: 10px 12px;
  font-size: 14px;
  font-weight: 600;
}

.download-button {
  background: var(--primary);
  color: var(--primary-text);
}

.download-button:hover:not(:disabled) {
  background: var(--primary-hover);
}

.status-message,
.error-message {
  margin: 0;
  font-size: 12px;
  line-height: 1.6;
}

.status-message {
  color: var(--muted);
}

.error-message {
  color: var(--error-text);
}

.preference-error {
  margin-top: 12px;
}

.text-button {
  min-height: 32px;
  padding: 4px 0;
  background: transparent;
  color: var(--blue);
  font-size: 12px;
  font-weight: 600;
}

.text-button:hover {
  text-decoration: underline;
}

.action-feedback {
  text-align: center;
}

.recovery-actions,
.panel-progress {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.header-actions {
  display: flex;
  gap: 4px;
}

.preferences {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
  padding-top: 16px;
  font-size: 14px;
}

.stacked {
  align-items: stretch;
  flex-direction: column;
  gap: 8px;
}

.stacked select {
  width: 100%;
}

.preferences .setting-row{min-height:44px;padding:8px 12px;gap:8px}
.preferences select{width:148px;max-width:100%;flex:0 1 148px}
.preferences .setting-row > span:first-child{min-width:0;overflow-wrap:anywhere}
.preferences .select-field{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,148px)}
.preferences .select-field select{width:100%}
.preferences .stacked input{min-width:0;max-width:100%}
.preferences small{display:block;font-size:12px;line-height:1.45;color:var(--muted);margin-top:4px}
.preferences small.error-message{color:var(--error-text)}
.preferences input{cursor:text}
.nav-row{width:100%;background:transparent;color:inherit;text-align:left;border-radius:0}
.nav-row:hover{background:var(--control)}
.nav-row span{color:var(--muted);font-size:20px}
.preferences .settings-group{overflow:hidden}
.nav-row:focus-visible{outline-offset:-3px}
.subheading{display:flex;align-items:center;gap:20px}
.subheading h2{margin:0;font-size:14px}
.reset{display:flex;flex-wrap:wrap;justify-content:space-between}
.preview{overflow-wrap:anywhere}
.popup-header{position:sticky;top:0;background:var(--bg);z-index:1}
.settings-heading {
  margin: 4px 2px 8px;
  color: var(--muted);
  font-size: 12px;
  font-weight: 600;
}

body.options {width:min(100%,480px);margin:auto}
[hidden]{display:none!important}
.downloads{display:grid;gap:12px;padding-top:16px;max-height:460px;overflow:auto}
article{background:var(--surface);border-radius:12px;padding:14px;display:grid;gap:6px;overflow-wrap:anywhere;font-size:14px;line-height:1.45}
progress{width:100%;height:8px;accent-color:var(--blue)}
.job-actions{display:flex;gap:14px}
.setting-row:has(.toggle){cursor:pointer}
input[type=text]{width:100%;font:inherit}
.download-button{width:100%;min-height:40px;font-weight:600}

@media (prefers-color-scheme: dark) { :root:not([data-theme=light]) { ${darkPalette} } }
:root[data-theme=light]{color-scheme:light}
:root[data-theme=dark],:host([dark]) { color-scheme:dark; ${darkPalette} }
.preference-error{padding:10px 12px;border-radius:8px;background:var(--error-bg)}`;
export function installTheme() {
  const style = document.createElement("style");
  style.textContent = theme;
  document.head.append(style);
}
