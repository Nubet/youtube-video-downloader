export const pageStyles = `
:host{display:inline-flex;flex:none;margin-inline:8px 0;font:14px Roboto,Arial,sans-serif;color:var(--text);color-scheme:light}
:host([dark]){color-scheme:dark}
:host([floating]){position:fixed;top:68px;right:24px;z-index:2020}
.trigger{gap:7px;white-space:nowrap;height:36px;border-radius:20px;padding:0 16px 0 12px;font-weight:500;background:var(--yt-spec-badge-chip-background,var(--control));color:var(--yt-spec-text-primary,var(--text))}
.trigger:hover{background:var(--yt-spec-button-chip-background-hover,var(--control-hover))}
.trigger svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round}
:host([short]) .trigger{width:48px;height:48px;border-radius:50%;padding:0}
:host([short]) .trigger span{display:none}
:host([detached]){position:fixed;width:0;height:0;margin:0!important;z-index:2020}
:host([compact]) .trigger span{display:none}
:host([compact]) .trigger{width:36px;padding:0}
.more{height:36px;min-width:28px;padding:0 8px;border-radius:0 20px 20px 0;margin-left:1px;background:var(--yt-spec-badge-chip-background,var(--control));color:var(--yt-spec-text-primary,var(--text))}
.more:hover{background:var(--yt-spec-button-chip-background-hover,var(--control-hover))}
:host([split]) .trigger{border-radius:20px 0 0 20px}
:host([short][split]){flex-direction:column;align-items:center;gap:3px}
:host([short][split]) .trigger{border-radius:50%}
:host([short]) .more{border-radius:14px;height:24px;width:40px}
[popover]{position:fixed;inset:auto;margin:0;width:min(328px,100vw - 24px);max-height:calc(100dvh - 24px);overflow:auto;overscroll-behavior:contain;padding:16px;border:1px solid var(--border);border-radius:16px;background:var(--bg);color:var(--text);box-shadow:0 8px 30px #0003;font:14px system-ui}
header{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}
header .icon-button{font-size:22px}
aside{position:fixed;right:16px;bottom:16px;z-index:2020;width:min(320px,100vw - 32px);font:14px system-ui}
aside:empty{display:none}
.downloads{max-height:50vh;padding:4px}
article{border:1px solid var(--border);box-shadow:0 3px 12px #0002}
@media(max-width:700px){.trigger span{display:none}.trigger{width:36px;padding:0}}
`;
