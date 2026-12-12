import type { CookiePaybackPlanner } from "../core/predictor";
import { Game, ensureCCSE, l, PlaySound } from "../core/globals";

function isEditingOptions() {
  const focused = document.activeElement;
  return Game.onMenu === "prefs" && focused && document.getElementById("menu")?.contains(focused)
    && focused.matches('input,textarea,select,[contenteditable="true"]');
}

export function installOptionsFocusGuard() {
  const original = Game.UpdateMenu;
  if (typeof original !== "function") return () => {};
  let active = true;
  const guarded = function (this: unknown, ...args: any[]) {
    if (active && isEditingOptions()) return;
    return original.apply(this, args);
  };
  Game.UpdateMenu = guarded;
  return () => {
    active = false;
    if (Game.UpdateMenu === guarded) Game.UpdateMenu = original;
  };
}

export function getButtonID(this: CookiePaybackPlanner, config: string) {
  return `CookieProfitPredictor_${config}`;
}

function bindToggles(planner: CookiePaybackPlanner, menu: HTMLElement) {
  planner.optionEvents?.abort();
  planner.optionEvents = new AbortController();
  // Other mods can rebuild the menu contents from HTML, dropping node listeners.
  const handle = (event: Event) => {
    const button = (event.target as Element)?.closest<HTMLElement>("a[data-cpp-toggle]");
    if (!button) return;
    const key = button.dataset.cppToggle as keyof typeof planner.config;
    if (button.id !== planner.getButtonID(key) || typeof planner.config[key] !== "boolean") return;
    if (event.type !== "click") {
      const { key, repeat } = event as KeyboardEvent;
      if (key !== "Enter" && key !== " ") return;
      event.preventDefault();
      if (repeat || (event.type === "keydown") !== (key === "Enter")) return;
    }
    (planner.config as any)[key] = !planner.config[key];
    planner.markConfigDirty();
    planner.updateButtonState(key, button.dataset.cppLabel!, button);
    PlaySound("snd/tick.mp3");
  };
  for (const type of ["click", "keydown", "keyup"]) {
    menu.addEventListener(type, handle, { capture: true, signal: planner.optionEvents.signal });
  }
}

export function toggleButton(this: CookiePaybackPlanner, config: string, text: string) {
  const button = document.createElement("a");
  button.classList.add("smallFancyButton", "prefButton", "option");
  button.setAttribute("role", "button");
  button.tabIndex = 0;
  button.id = this.getButtonID(config);
  button.dataset.cppToggle = config;
  button.dataset.cppLabel = text;
  this.updateButtonState(config, text, button);
  return button;
}

export function updateButtonState(this: CookiePaybackPlanner, config: string, text: string, button: HTMLElement) {
  const value = (this.config as any)[config];
  button.setAttribute("aria-pressed", String(value));
  button.classList.toggle("off", !value);
  button.textContent = `${text} ${value ? "On" : "Off"}`;
  const sort_dependent_configs = ["sortGrandmapocalypse", "sortWizardTower"];
  if (config === "enableSort") {
    sort_dependent_configs.forEach((buttonId) => {
      const toggleButton = l(this.getButtonID(buttonId));
      if (toggleButton) {
        toggleButton.style.opacity = (this.config as any)[buttonId] && this.config.enableSort ? "1" : "0.5";
      }
    });
  }
  if (sort_dependent_configs.includes(config)) {
    button.style.opacity = value && this.config.enableSort ? "1" : "0.5";
  }
}

export function sortingDiv(this: CookiePaybackPlanner) {
  const sortingDiv = document.createElement("div");

  const wizardTowerName = Game.Objects["Wizard tower"]?.dname || "Wizard tower";
  const toggleButtons = [
    { config: "enableSort", text: "Sort by payback rate" },
    { config: "sortGrandmapocalypse", text: "Grandmapocalypse" },
    { config: "sortWizardTower", text: wizardTowerName },
  ];

  toggleButtons.forEach((button) => {
    sortingDiv.appendChild(this.toggleButton(button.config, button.text));
  });

  return sortingDiv;
}

export function autoBuyDiv(this: CookiePaybackPlanner) {
  const autoBuyDiv = document.createElement("div");
  autoBuyDiv.appendChild(this.toggleButton("autoBuy", "Auto buy best deal"));
  autoBuyDiv.appendChild(this.toggleButton("autoBuyLuck", "Auto buy special upgrades"));
  const autoBuyHint = document.createElement("p");
  autoBuyHint.textContent = "Auto-buy confirms the One mind warning only when buying that upgrade. Selected golden cookie, dragon, Santa, reindeer, Easter, garden, fortune and pledge-duration upgrades take priority when affordable, keeping your bank reserve and respecting vaulted upgrades. Chocolate egg is excluded from priority. Click upgrades use your observed click rate over the past 5 minutes, updated every 30 seconds; their value uses current click income.";
  autoBuyDiv.appendChild(autoBuyHint);
  autoBuyDiv.appendChild(this.toggleButton("enablePerfProfiler", "Enable perf profiler logs"));
  const button = this.toggleButton("experimentalBatch", "Experimental bulk100 acceleration");
  const hint = document.createElement("p");
  hint.id = this.getButtonID("experimentalBatchHint");
  hint.textContent = "Off by default. Game 2.053 only. One building is checked per update; unchecked buildings or checks older than 10 seconds use native calculations. Recommendations may differ between checks; any detected mismatch disables acceleration. Bank reserve checks remain native.";
  button.setAttribute("aria-describedby", hint.id);
  autoBuyDiv.append(button, hint);
  return autoBuyDiv;
}

export function bankingDiv(this: CookiePaybackPlanner) {
  const bankingSecondsInput = document.createElement("input");
  bankingSecondsInput.type = "number";
  bankingSecondsInput.min = "0";
  bankingSecondsInput.style.width = "6em";
  bankingSecondsInput.id = "CookieProfitPredictorBankingSecondsInput";
  bankingSecondsInput.value = String(Number(this.config.bankingSeconds));
  bankingSecondsInput.onchange = bankingSecondsInput.onpaste = bankingSecondsInput.oninput = () => {
    bankingSecondsInput.value = bankingSecondsInput.value.replace(/[^0-9]/g, "");
    this.config.bankingSeconds = Number(bankingSecondsInput.value);
    this.markConfigDirty();
  };

  const bankingLabel = document.createElement("label");
  bankingLabel.innerHTML =
    "<br>Items will get locked to keep at least X second of cookies in bank.<br>Maximum [Lucky!] payout requires 6000 CpS<br>Maximum [Lucky!] payout during Frenzy (7x, usually enabled by [Get Lucky]) requires 42000 CpS<br>Maximum [Cookie chain] payout requires 43200 CpS<br>Maximum [Cookie chain] payout during Frenzy (7x, usually enabled by [Get Lucky]) requires 302400 CpS";

  const bankingDiv = document.createElement("div");
  bankingDiv.appendChild(this.toggleButton("isBanking", "Banking cookies"));
  bankingDiv.appendChild(bankingSecondsInput);
  bankingDiv.appendChild(bankingLabel);
  return bankingDiv;
}

export function intervalBoxDiv(this: CookiePaybackPlanner) {
  const updateTimeLabel = document.createElement("div");
  updateTimeLabel.style.float = "left";
  updateTimeLabel.innerHTML = "UI Update Interval";

  const updateTimeValue = document.createElement("div");
  updateTimeValue.style.float = "right";
  updateTimeValue.id = "CookieProfitPredictor_UpdateMSValue";
  updateTimeValue.innerHTML = this.config.updateMS + "ms";

  const updateTimeSlider = document.createElement("input");
  updateTimeSlider.classList.add("slider");
  updateTimeSlider.id = "CookieProfitPredictor_UpdateMSSlider";
  updateTimeSlider.style.clear = "both";
  updateTimeSlider.type = "range";
  updateTimeSlider.min = "500";
  updateTimeSlider.max = "10000";
  updateTimeSlider.step = "100";
  updateTimeSlider.value = String(this.config.updateMS);
  updateTimeSlider.onchange = updateTimeSlider.oninput = () => {
    PlaySound("snd/tick.mp3");
    this.config.updateMS = Number(updateTimeSlider.value);
    this.markConfigDirty();
    l("CookieProfitPredictor_UpdateMSValue").innerHTML = this.config.updateMS + "ms";
  };

  const intervalBoxDiv = document.createElement("div");
  intervalBoxDiv.classList.add("sliderBox");
  intervalBoxDiv.appendChild(updateTimeLabel);
  intervalBoxDiv.appendChild(updateTimeValue);
  intervalBoxDiv.appendChild(updateTimeSlider);
  return intervalBoxDiv;
}

export function colorPickerDiv(this: CookiePaybackPlanner) {
  const colorPickerDiv = document.createElement("div");
  const colorPickers = [
    { config: "color0", label: "(best payback rate color)" },
    { config: "color1", label: "(2nd payback rate color)" },
    { config: "color7", label: "(8th payback rate color)" },
    { config: "color15", label: "(16th payback rate color)" },
    { config: "colorLast", label: "(worst payback rate color)" },
  ];

  colorPickers.forEach((picker) => {
    const colorPicker = document.createElement("input");
    colorPicker.type = "color";
    colorPicker.id = `CookieProfitPredictor${picker.config}Picker`;
    colorPicker.value = (this.config as any)[picker.config];
    colorPicker.onchange = () => {
      (this.config as any)[picker.config] = colorPicker.value;
      this.markConfigDirty();
    };

    const colorPickerLabel = document.createElement("label");
    colorPickerLabel.innerHTML = picker.label;

    colorPickerDiv.appendChild(colorPicker);
    colorPickerDiv.appendChild(colorPickerLabel);
    colorPickerDiv.appendChild(document.createElement("br"));
  });
  return colorPickerDiv;
}

export function addOptionsMenu(this: CookiePaybackPlanner) {
  if (isEditingOptions()) return;
  const menu = document.getElementById("menu");
  if (menu) bindToggles(this, menu);
  const body = document.createElement("div");
  body.classList.add("listing");
  body.appendChild(this.sortingDiv());
  body.appendChild(document.createElement("br"));
  body.appendChild(this.autoBuyDiv());
  body.appendChild(document.createElement("br"));
  body.appendChild(this.bankingDiv());
  body.appendChild(document.createElement("br"));
  body.appendChild(this.intervalBoxDiv());
  body.appendChild(document.createElement("br"));
  body.appendChild(this.colorPickerDiv());
  ensureCCSE().AppendCollapsibleOptionsMenu(this.displayname, body);
}
