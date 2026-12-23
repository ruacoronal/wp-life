// Bütün arayüz parçalarının ortak stili (gölge DOM içine konur, WhatsApp'ın stiline karışmaz).
globalThis.wcStil = `
:host { all: initial; }
* { box-sizing: border-box; }
.k {
  color-scheme: light;
  --zemin: #ffffff; --yuzey: #ffffff; --cizgi: #d3e4dc; --murekkep: #0a2e25; --soluk: #4d675e; --renk: #087a59; --renk-koyu: #05593f; --dugme-yazi: #ffffff; --uyari: #b3321c; --secim: #e9f6f0;
  --sol: #0b8f69; --sag: #a8e53a; --kesisim: #0a5a45; --baslik: "WPL Unbounded", "WPL Rubik", "Segoe UI", sans-serif;
  font: 450 13.5px/1.45 "WPL Rubik", "Segoe UI", system-ui, sans-serif; color: var(--murekkep);
}
.k.koyu { color-scheme: dark; --zemin: #0b1a16; --yuzey: #11251f; --cizgi: #244238; --murekkep: #effaf5; --soluk: #9fbbb0; --renk: #35d6a0; --renk-koyu: #6be8be; --dugme-yazi: #04241a; --uyari: #ff9a82; --secim: #153329; --sol: #19b88a; --sag: #b9f24d; }
button, input, textarea, select { font: inherit; color: inherit; }
button { cursor: pointer; background: none; border: 0; padding: 0; }
button:focus-visible, input:focus-visible, textarea:focus-visible, select:focus-visible, a:focus-visible { outline: 2px solid var(--renk); outline-offset: 1px; }
button:disabled { opacity: .5; cursor: default; }
svg.i { width: 16px; height: 16px; flex: none; fill: none; stroke: currentColor; stroke-width: 2.25; stroke-linecap: round; stroke-linejoin: round; display: block; }

.cubuk { position: fixed; inset: 0 0 auto 0; height: 38px; display: flex; align-items: stretch; background: var(--zemin); border-bottom: 1px solid var(--cizgi); padding: 0 8px; gap: 2px; z-index: 900; }
.logo { display: flex; align-items: center; padding: 0 12px 0 6px; flex: none; }
.logo svg { height: 18px; width: auto; display: block; }
.hesap { display: flex; align-items: center; gap: 6px; padding: 0 10px; color: var(--soluk); font-weight: 600; border-bottom: 3px solid transparent; border-top: 3px solid transparent; max-width: 190px; }
.hesap span.ad { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.hesap:hover { color: var(--murekkep); }
.hesap.secili { color: var(--murekkep); border-bottom-color: var(--renk); font-weight: 700; }
.hesap .sayi { color: var(--renk); font-weight: 600; font-variant-numeric: tabular-nums; }
.simge { display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 30px; border-radius: 6px; color: var(--soluk); align-self: center; flex: none; }
.simge:hover, .simge.acik { background: var(--secim); color: var(--murekkep); }
.bosluk { flex: 1; }

.panel { position: fixed; top: 38px; right: 0; bottom: 0; width: 350px; background: var(--zemin); border-left: 1px solid var(--cizgi); display: flex; flex-direction: column; z-index: 890; }
.sekmeler { display: flex; border-bottom: 1px solid var(--cizgi); padding: 0 6px; }
.sekmeler button { flex: 1; display: flex; justify-content: center; padding: 10px 0 8px; color: var(--soluk); border-bottom: 2px solid transparent; }
.sekmeler button:hover { color: var(--murekkep); }
.sekmeler button.secili { color: var(--renk); border-color: var(--renk); }
.govde { overflow-y: auto; padding: 14px 16px 28px; flex: 1; }
h2 { font-family: var(--baslik); font-size: 18px; line-height: 1.25; font-weight: 850; margin: 0 0 12px; }
h3 { font-size: 14px; font-weight: 750; margin: 22px 0 6px; }
p { margin: 0 0 8px; }
.soluk { color: var(--soluk); }
.uyari { color: var(--uyari); }
.kucuk { font-size: 12px; }
.satir { display: flex; align-items: flex-start; gap: 8px; padding: 8px 0; border-bottom: 1px solid var(--cizgi); }
.satir .ic { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.satir .ic > div { white-space: pre-wrap; }
.satir.bitti .ic { color: var(--soluk); text-decoration: line-through; }
button.satir { width: 100%; text-align: left; }
button.satir:hover { background: var(--secim); }
.alan { display: block; width: 100%; background: var(--yuzey); border: 1px solid var(--cizgi); border-radius: 6px; padding: 7px 9px; margin: 0 0 8px; }
textarea.alan { min-height: 68px; resize: vertical; }
label.ay { display: flex; align-items: center; gap: 8px; padding: 6px 0; }
label.ay > span { flex: 1; }
label.ay .alan { width: auto; margin: 0; }
input[type=checkbox] { width: 16px; height: 16px; accent-color: var(--renk); margin: 1px 0 0; flex: none; }
.dugmeler { display: flex; flex-wrap: wrap; gap: 6px; margin: 4px 0 10px; }
.d { display: inline-flex; align-items: center; gap: 6px; padding: 6px 11px; border: 1px solid var(--cizgi); border-radius: 8px; background: var(--yuzey); font-weight: 650; }
.d:hover:not(:disabled) { border-color: var(--renk); color: var(--renk); }
.d.ana { background: var(--renk); color: var(--dugme-yazi); border-color: var(--renk); font-weight: 750; }
.d.ana:hover:not(:disabled) { background: var(--renk-koyu); border-color: var(--renk-koyu); color: var(--dugme-yazi); }
.d svg.i { width: 14px; height: 14px; }
.bag { color: var(--renk); font-weight: 600; text-decoration: underline; text-underline-offset: 2px; }
.sonuc { white-space: pre-wrap; background: var(--yuzey); border: 1px solid var(--cizgi); border-radius: 6px; padding: 9px 10px; margin: 0 0 8px; user-select: text; overflow-wrap: anywhere; }
.ilerleme { height: 3px; background: var(--cizgi); margin: 6px 0 10px; overflow: hidden; }
.ilerleme i { display: block; height: 100%; background: var(--renk); }

.takvim { display: grid; grid-template-columns: repeat(7, 1fr); margin: 0 0 12px; }
.takvim span { text-align: center; color: var(--soluk); font-size: 11px; padding: 4px 0; }
.takvim button { height: 34px; border-radius: 6px; position: relative; font-variant-numeric: tabular-nums; }
.takvim button:hover { background: var(--secim); }
.takvim .baska { color: var(--soluk); opacity: .55; }
.takvim .bugun { color: var(--renk); font-weight: 700; }
.takvim .secili { background: var(--renk); color: var(--dugme-yazi); font-weight: 750; }
.takvim .var::after { content: ""; position: absolute; left: 50%; bottom: 4px; width: 12px; height: 2px; margin-left: -6px; background: var(--renk); }

.menu { position: fixed; min-width: 200px; background: var(--yuzey); border: 1px solid var(--cizgi); border-radius: 8px; padding: 4px; box-shadow: 0 6px 24px rgba(0, 0, 0, .16); z-index: 950; }
.menu button { display: flex; width: 100%; align-items: center; gap: 9px; padding: 7px 9px; border-radius: 5px; text-align: left; }
.menu button:hover, .menu button.secili { background: var(--secim); }
.menu svg.i { color: var(--soluk); }
.pencere-alt { position: fixed; inset: 0; background: rgba(0, 0, 0, .38); display: flex; align-items: center; justify-content: center; z-index: 990; }
.pencere-alt.dolu { background: var(--zemin); }
.pencere { width: 330px; background: var(--zemin); border: 1px solid var(--cizgi); border-radius: 10px; padding: 18px; }
.dolu .pencere { border: 0; }
.tost { position: fixed; left: 50%; bottom: 84px; transform: translateX(-50%); max-width: 460px; background: #0a2e25; color: #ffffff; font-weight: 600; border-radius: 8px; padding: 10px 14px; z-index: 999; }
.arti-dugme { position: fixed; width: 26px; height: 26px; border-radius: 6px; background: var(--yuzey); border: 1px solid var(--cizgi); display: flex; align-items: center; justify-content: center; z-index: 800; color: var(--soluk); }
.arti-dugme:hover { color: var(--murekkep); }
.ortu { position: fixed; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; background: var(--zemin); z-index: 700; }
.yazi-serit { display: flex; align-items: center; gap: 4px; padding: 5px 12px 0; }
.yazi-serit button { display: inline-flex; align-items: center; gap: 5px; padding: 4px 8px; border-radius: 5px; color: var(--soluk); font-size: 12px; }
.yazi-serit button:hover:not(:disabled) { background: var(--secim); color: var(--murekkep); }
.yazi-serit .calisiyor { color: var(--uyari); }
.yazi-serit svg.i { width: 14px; height: 14px; }
.dokum { max-width: 520px; padding: 6px 9px 8px; }
.dokum .metin { white-space: pre-wrap; user-select: text; margin: 0 0 6px; }
.dokum .alt { display: flex; gap: 12px; font-size: 12px; }
`;
