import { app } from "../../scripts/app.js";
import { api } from "../../scripts/api.js";
const { batchSizeNode, choosePanelTarget, discover, featureStates, FEATURES, findBaseFreeU, hasImageStage, makePlan, reuseDynamicMetadata } = (() => {
  const FEATURES = Object.freeze({
    hires: { label: "Hires fix", nodes: ["ImageScale", "ImageScaleBy", "ImageUpscaleWithModel", "KSampler", "KSamplerAdvanced"] },
    refiner: { label: "Refiner", nodes: ["KSampler", "KSamplerAdvanced"] },
    detailer: { label: "ADetailer", nodes: ["FaceDetailer", "DetailerForEach", "DetailerForEachPipe", "FaceDetailerPipe"],
      install: [["Impact Pack", "https://github.com/ltdrdata/ComfyUI-Impact-Pack"],
        ["Impact Subpack", "https://github.com/ltdrdata/ComfyUI-Impact-Subpack"]] },
    freeu: { label: "FreeU V2", nodes: ["FreeU_V2"] },
    dynamic: { label: "Dynamic Prompts", nodes: ["DPRandomGenerator"],
      install: [["Dynamic Prompts", "https://github.com/adieyal/comfyui-dynamicprompts"]] },
    ultimate: { label: "Ultimate SD Upscale", nodes: ["UltimateSDUpscale", "UltimateSDUpscaleNoUpscale"],
      install: [["Ultimate SD Upscale", "https://github.com/ssitu/ComfyUI_UltimateSDUpscale"]] },
  });

  const STAGES = new Set(["RestoreStudioImageStage", "RestoreStudioModelStage", "RestoreStudioTextStage"]);
  const OUTPUTS = new Set(["SaveImage", "PreviewImage"]);
  const SAMPLERS = new Set(["KSampler", "KSamplerAdvanced", "SamplerCustom", "SamplerCustomAdvanced"]);
  const BASE_ONLY = new Set(["EmptyLatentImage", "EmptySD3LatentImage", "EmptyHunyuanLatentVideo", "EmptyMochiLatentVideo"]);
  const MODEL_INPUT = /^(ckpt_name|model_name|upscale_model|vae_name|lora_name|unet_name|clip_name\d*)$/;

  function isLink(value) {
    return Array.isArray(value) && value.length === 2 && typeof value[0] === "string" && Number.isInteger(value[1]);
  }

  const titleOf = node => node?._meta?.title || node?.class_type || "";

  function legacyRole(title) {
    title = title.replace(/^[①-⑳]\s*/, "");
    if (/^Hires fix 켜기\/끄기|Hires fix 전체|Hires fix ON\/OFF/i.test(title)) return "hires";
    if (/^Refiner 켜기\/끄기/i.test(title)) return "refiner";
    if (/^ADetailer 전체 켜기\/끄기/i.test(title)) return "detailer";
    if (/^ADetailer \d+ 켜기\/끄기/i.test(title)) return "detailer-part";
    return null;
  }

  function gateOf(node) {
    if (STAGES.has(node?.class_type) && Object.hasOwn(FEATURES, node.inputs?.stage)) {
      return { group: node.inputs.stage, state: node.inputs.enabled, legacy: false };
    }
    if (node?.class_type === "ComfySwitchNode") {
      const group = legacyRole(titleOf(node));
      if (group) return { group, state: node.inputs.switch, legacy: true };
    }
    return null;
  }

  function ancestors(prompt, start, stop = new Set(), inputsOf = node => Object.values(node.inputs ?? {})) {
    const visited = new Set();
    const visiting = new Set();
    function visit(id) {
      if (visiting.has(id)) throw new Error("Circular workflow connection.");
      if (visited.has(id)) return;
      if (!prompt[id]) throw new Error("A connected node is missing from the active workflow.");
      visiting.add(id);
      if (!stop.has(id)) {
        for (const value of inputsOf(prompt[id])) {
          if (isLink(value)) visit(value[0]);
        }
      }
      visited.add(id);
      visiting.delete(id);
    }
    visit(start);
    return visited;
  }

  function discover(prompt) {
    const targets = Object.keys(prompt).filter(id => OUTPUTS.has(prompt[id].class_type));
    return targets.map(id => {
      try {
        const upstream = ancestors(prompt, id);
        const anchors = [...upstream].filter(key => prompt[key].class_type === "RestoreStudioAnchor");
        const legacy = [...upstream].some(key => gateOf(prompt[key])?.legacy);
        const legacyAnchors = legacy && anchors.length === 0
          ? [...upstream].filter(key => {
            const node = prompt[key];
            const sampler = node.inputs?.samples;
            return node.class_type === "VAEDecode" && isLink(sampler) &&
              prompt[sampler[0]]?.class_type === "KSamplerAdvanced" && /^KSampler - FreeU 구간/.test(titleOf(prompt[sampler[0]]));
          })
          : [];
        const boundaries = anchors.length ? anchors : legacyAnchors;
        return { id, label: titleOf(prompt[id]), boundary: boundaries.length === 1 ? boundaries[0] : null,
          legacy: legacy && boundaries.length === 1 };
      } catch (error) {
        return { id, label: titleOf(prompt[id]), boundary: null, reason: error.message };
      }
    });
  }

  function batchSizeNode(prompt, target) {
    if (!target) return null;
    try {
      const path = ancestors(prompt, target.boundary ?? target.id);
      const ids = [...path].filter(id => Object.hasOwn(prompt[id].inputs ?? {}, "batch_size"));
      return ids.length === 1 && Number.isSafeInteger(prompt[ids[0]].inputs.batch_size) ? ids[0] : null;
    } catch {
      return null;
    }
  }

  function choosePanelTarget(prompt, targets, selectedIds, preferredId, manualId) {
    const selectedOutputs = targets.filter(target => selectedIds.has(target.id));
    if (selectedOutputs.length === 1) return selectedOutputs[0];
    const manual = targets.find(target => target.id === manualId);
    if (manual) return manual;
    const anchored = targets.filter(target => target.boundary);
    const usable = anchored.filter(target => hasImageStage(prompt, target));
    const matching = usable.filter(target => {
      if (!selectedIds.size) return false;
      const path = ancestors(prompt, target.id, new Set([target.boundary]));
      return [...selectedIds].some(id => path.has(id));
    });
    if (matching.length === 1) return matching[0];

    const candidates = [matching, usable, anchored, targets].find(list => list.length) ?? [];
    return candidates.find(target => target.id === preferredId) ??
      candidates.find(target => selectedIds.has(target.id)) ?? candidates[0];
  }

  function hasImageStage(prompt, target) {
    return Boolean(target?.boundary && gatesIn(prompt, target).some(gate =>
      IMAGE_STAGES.includes(gate.group) && operationsInBranch(prompt, gate, target.boundary).length));
  }

  function findBaseFreeU(prompt, target) {
    if (prompt[target?.boundary]?.class_type !== "RestoreStudioAnchor") return null;
    const samplers = [...ancestors(prompt, target.boundary)].filter(id => SAMPLERS.has(prompt[id].class_type));
    const stages = new Set(samplers.flatMap(id => {
      const model = prompt[id].inputs?.model;
      if (!isLink(model)) return [];
      const stage = prompt[model[0]];
      if (stage?.class_type !== "RestoreStudioModelStage") return [];
      const { stage: feature, enabled, on_true, on_false } = stage.inputs ?? {};
      return feature === "freeu" && typeof enabled === "boolean" &&
        isLink(on_true) && prompt[on_true[0]]?.class_type === "FreeU_V2" &&
        isLink(on_false) && prompt[on_false[0]] ? [model[0]] : [];
    }));
    return stages.size === 1 ? stages.values().next().value : null;
  }

  function gatesIn(prompt, target) {
    const active = ancestors(prompt, target.id, new Set([target.boundary]));
    const staged = new Set();
    if (target.legacy) {
      for (const id of active) {
        const gate = gateOf(prompt[id]);
        if (gate && ["freeu", "dynamic"].includes(gate.group)) {
          for (const member of branchNodes(prompt, { id, ...gate }, target.boundary)) {
            if (isOperation(prompt[member], gate.group)) staged.add(member);
          }
        }
      }
    }
    return [...active].flatMap(id => {
      const node = prompt[id];
      const gate = gateOf(node);
      if (gate) return [{ id, ...gate }];
      if (!target.legacy || staged.has(id)) return [];
      if (node.class_type === "FreeU_V2") {
        return [{ id, group: "freeu", state: true, direct: "model" }];
      }
      if (node.class_type === "DPRandomGenerator") {
        return [{ id, group: "dynamic", state: true, direct: "text" }];
      }
      return [];
    });
  }

  function branchNodes(prompt, gate, boundary, selectedOnly = false) {
    const node = prompt[gate.id];
    if (gate.direct) return [gate.id];
    const on = node.inputs?.on_true;
    const off = node.inputs?.on_false;
    if (!isLink(on)) return [];
    const stop = new Set([boundary]);
    if (isLink(off)) stop.add(off[0]);
    if (!selectedOnly) return [...ancestors(prompt, on[0], stop)].filter(id => !stop.has(id));
    const visited = new Set();
    function visit(id) {
      if (stop.has(id) || visited.has(id) || !prompt[id]) return;
      visited.add(id);
      const child = prompt[id];
      const childGate = gateOf(child);
      const inputs = childGate && typeof childGate.state === "boolean"
        ? [child.inputs[childGate.state ? "on_true" : "on_false"]]
        : Object.values(child.inputs ?? {});
      for (const input of inputs) if (isLink(input)) visit(input[0]);
    }
    visit(on[0]);
    return [...visited];
  }

  const IMAGE_STAGES = ["hires", "refiner", "detailer", "ultimate"];

  function activeInputs(node) {
    const gate = gateOf(node);
    return gate && typeof gate.state === "boolean"
      ? [node.inputs[gate.state ? "on_true" : "on_false"]]
      : Object.values(node.inputs ?? {});
  }

  function isRegistered(classType, objectInfo) {
    return objectInfo == null || Object.hasOwn(objectInfo, classType);
  }

  function invalidModel(prompt, ids, objectInfo) {
    if (!objectInfo) return null;
    for (const id of ids) {
      const node = prompt[id];
      const info = objectInfo[node.class_type];
      if (!info) continue;
      for (const [key, value] of Object.entries(node.inputs ?? {})) {
        const definition = info.input?.required?.[key] ?? info.input?.optional?.[key];
        const options = Array.isArray(definition?.[0]) ? definition[0] : definition?.[1]?.options;
        if (MODEL_INPUT.test(key) && typeof value === "string" && Array.isArray(options) && !options.includes(value)) {
          return { node: titleOf(node), value };
        }
      }
    }
    return null;
  }

  function featureStates(prompt, target, objectInfo) {
    const gates = target?.boundary ? gatesIn(prompt, target) : [];
    const stop = new Set([target?.boundary]);
    const reachable = target?.boundary ? ancestors(prompt, target.id, stop) : [];
    const active = target?.boundary ? ancestors(prompt, target.id, stop, activeInputs) : new Set();
    const stagedDynamic = new Set(gates.filter(gate => gate.group === "dynamic" && !gate.direct)
      .flatMap(gate => operationsInBranch(prompt, gate, target.boundary)));
    const directDynamic = [...reachable].filter(id => prompt[id].class_type === "DPRandomGenerator" && !stagedDynamic.has(id));
    return Object.entries(FEATURES).map(([key, spec]) => {
      const installed = spec.nodes.some(name => isRegistered(name, objectInfo));
      const connected = gates.filter(gate => gate.group === key && operationsInBranch(prompt, gate, target.boundary).length)
        .map(gate => {
          const ids = branchNodes(prompt, gate, target.boundary, true);
          const missingNodes = [...new Set(ids.map(id => prompt[id].class_type).filter(type => !isRegistered(type, objectInfo)))];
          const missingModel = missingNodes.length ? null : invalidModel(prompt, ids, objectInfo);
          const state = missingNodes.length ? "install" : missingModel ? "model" : "ready";
          return { gate, state, missingModel, missingNodes, inUse: active.has(gate.id) && gate.state === true };
        });
      const candidates = connected.length > 1
        ? connected.filter(({ gate }) => gate.state === true)
        : connected;
      const unavailable = candidates.some(branch => branch.state === "install");
      const missingModel = candidates.find(branch => branch.missingModel)?.missingModel ?? null;
      const missingNodes = [...new Set(candidates.flatMap(branch => branch.missingNodes))];
      let state = "ready";
      if (!installed || unavailable) state = "install";
      else if (!connected.length) state = "connect";
      else if (!candidates.length) state = "inactive";
      else if (missingModel) state = "model";
      const enabled = connected.some(({ gate }) => gate.state === true);
      const switches = connected.flatMap(({ gate, state, missingModel, missingNodes, inUse }) =>
        !gate.direct && typeof gate.state === "boolean" ? [{
          id: gate.id, field: gate.legacy ? "switch" : "enabled", name: titleOf(prompt[gate.id]),
          enabled: gate.state, state, missingModel, missingNodes, inUse,
        }] : []);
      const direct = key === "dynamic" && directDynamic.length ? {
        enabled: directDynamic.some(id => active.has(id)),
        inUse: directDynamic.some(id => active.has(id)),
        state: installed ? "ready" : "install", missingNodes: installed ? [] : ["DPRandomGenerator"],
      } : null;
      return { key, state, missingModel, missingNodes, enabled, switches, multiple: connected.length > 1,
        inUse: connected.some(branch => branch.inUse), direct };
    });
  }

  function isOperation(node, feature) {
    return FEATURES[feature]?.nodes.includes(node.class_type) ?? false;
  }

  function operationsInBranch(prompt, gate, boundary) {
    const group = gate.group === "detailer-part" ? "detailer" : gate.group;
    return branchNodes(prompt, gate, boundary).filter(id => isOperation(prompt[id], group));
  }

  function dynamicSeed(node) {
    const value = node.inputs?.seed;
    if (!Number.isSafeInteger(value) || value < 0 || !["No", "Yes"].includes(node.inputs?.autorefresh)) {
      throw new Error("Dynamic Prompts requires a fixed numeric seed and a supported Random Generator.");
    }
    node.inputs.autorefresh = "No";
  }

  function decodeJson(value) {
    try { return JSON.parse(value || "{}"); } catch { return {}; }
  }

  function literalText(value, prompt) {
    if (typeof value === "string") return value;
    if (!isLink(value) || value[1] !== 0) return undefined;
    const node = prompt[value[0]];
    return ["PrimitiveString", "PrimitiveStringMultiline"].includes(node?.class_type) &&
      typeof node.inputs?.value === "string" ? node.inputs.value : undefined;
  }

  function reuseDynamicMetadata(plan, metadata) {
    const outputs = decodeJson(metadata?.dynamicprompts);
    const previous = decodeJson(metadata?.prompt);
    const reusable = Object.entries(plan.prompt).filter(([id, node]) => {
      if (node.class_type !== "DPRandomGenerator" || typeof outputs?.[id] !== "string") return false;
      const original = previous?.[id];
      const text = literalText(node.inputs?.text, plan.prompt);
      return original?.class_type === node.class_type && typeof text === "string" &&
        node.inputs.seed === original.inputs?.seed && text === literalText(original.inputs?.text, previous);
    });
    for (const [id] of reusable) {
      for (const node of Object.values(plan.prompt)) {
        for (const [key, value] of Object.entries(node.inputs ?? {})) {
          if (isLink(value) && value[0] === id && value[1] === 0) node.inputs[key] = outputs[id];
        }
      }
    }
    if (reusable.length) {
      const needed = ancestors(plan.prompt, plan.result);
      plan.prompt = Object.fromEntries([...needed].map(id => [id, plan.prompt[id]]));
      plan.stages = plan.stages.filter(stage => needed.has(stage.id));
    }
    return plan;
  }

  function makePlan(original, targetId, reference, job, objectInfo = null) {
    const target = discover(original).find(output => output.id === targetId);
    if (!target?.boundary) throw new Error(target?.reason || "Connect a single Restore Studio Base Image to the selected output.");
    if (!reference?.filename || !["output", "input", "temp", "studio"].includes(reference.type)) {
      throw new Error("Select a full image before applying post-processing.");
    }
    const prompt = structuredClone(original);
    const freshId = () => String(Math.max(0, ...Object.keys(prompt).map(key => /^\d+$/.test(key) ? Number(key) : 0)) + 1);
    const boundary = target.boundary;
    const protectedNodes = ancestors(prompt, boundary);
    const baseSampling = [...protectedNodes].filter(id => SAMPLERS.has(prompt[id].class_type) || BASE_ONLY.has(prompt[id].class_type));
    const gates = gatesIn(prompt, target);
    const gateById = new Map(gates.map(gate => [gate.id, gate]));
    const labels = new Map();
    for (const gate of gates) {
      const group = gate.group === "detailer-part" ? "detailer" : gate.group;
      const operations = operationsInBranch(prompt, gate, boundary);
      for (const id of operations) {
        if (group !== "detailer" || !labels.has(id) || gate.group === "detailer-part") labels.set(id, group);
      }
    }

    const source = freshId();
    const fileReference = JSON.stringify(reference);
    prompt[source] = { class_type: "RestoreStudioSource", inputs: { reference: fileReference } };
    const visited = new Set();
    function rewrite(value, visiting = new Set()) {
      if (!isLink(value)) return value;
      const [id, slot] = value;
      if (id === boundary) {
        if (slot !== 0) throw new Error("The marked image anchor has an invalid output.");
        return [source, 0];
      }
      if (visiting.has(id)) throw new Error("Circular workflow connection.");
      const node = prompt[id];
      if (!node) throw new Error("A connected node is missing from the active workflow.");
      const gate = gateById.get(id);
      const chain = new Set([...visiting, id]);
      if (gate) {
        const on = gate.state;
        if (slot !== 0 || typeof on !== "boolean") throw new Error("A stage switch must have a fixed on/off value.");
        if (!on || !gate.direct) {
          const branch = node.inputs[gate.direct ?? (on ? "on_true" : "on_false")];
          if (!isLink(branch)) {
            // Prompt gates may pass through plain text directly.
            if (!on && gate.group === "dynamic" && typeof branch === "string") return branch;
            throw new Error(`${FEATURES[gate.group]?.label ?? "ADetailer"}: connect the ${on ? "active" : "bypass"} path.`);
          }
          return rewrite(branch, chain);
        }
      }
      if (!visited.has(id)) {
        for (const [name, input] of Object.entries(node.inputs ?? {})) node.inputs[name] = rewrite(input, chain);
        if (node.class_type === "DPRandomGenerator") dynamicSeed(node);
        visited.add(id);
      }
      return value;
    }

    const images = rewrite(prompt[target.id].inputs?.images);
    if (!isLink(images) || images[0] === source) throw new Error("Enable a connected image post-processing stage first.");
    const result = freshId();
    prompt[result] = { class_type: "RestoreStudioTemporaryResult", inputs: { images, reference: fileReference, job } };
    const keep = ancestors(prompt, result);
    if (!keep.has(source) || keep.has(boundary) || baseSampling.some(id => keep.has(id))
        || [...keep].some(id => BASE_ONLY.has(prompt[id].class_type))) {
      throw new Error("The selected image path would rerun base generation.");
    }

    const unavailable = [...keep].find(id => !isRegistered(prompt[id].class_type, objectInfo));
    if (unavailable) throw new Error(`${prompt[unavailable].class_type}: install the required extension and restart ComfyUI.`);
    const model = invalidModel(prompt, keep, objectInfo);
    if (model) throw new Error(`${model.node}: choose an available model (${model.value || "none selected"}).`);

    const stages = [...keep].flatMap(id => {
      const node = prompt[id];
      let group = labels.get(id);
      if (!group && target.legacy) {
        group = Object.keys(FEATURES).find(key => ["detailer", "freeu", "dynamic", "ultimate"].includes(key) && isOperation(node, key));
      }
      return group ? [{ id, group, name: titleOf(node), weighted: SAMPLERS.has(node.class_type) }] : [];
    });
    const imageStage = stages.some(stage => IMAGE_STAGES.includes(stage.group));
    if (!imageStage) throw new Error("No supported image processing stage is connected to the selected output.");
    return { prompt: Object.fromEntries([...keep].map(id => [id, prompt[id]])), target: target.id, result, stages };
  }

  return { batchSizeNode, choosePanelTarget, discover, featureStates, FEATURES, findBaseFreeU, hasImageStage, makePlan, reuseDynamicMetadata };
})();
const { JobProgress, openMonitor, trackHistory } = (() => {
  const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

  function openMonitor(url, handler) {
    const socket = new WebSocket(url);
    socket.binaryType = "arraybuffer";
    socket.addEventListener("message", ({ data }) => {
      if (typeof data === "string") {
        let message;
        try { message = JSON.parse(data); } catch { return; }
        handler(message);
      } else if (data instanceof ArrayBuffer && data.byteLength > 8) {
        const header = new DataView(data);
        const type = header.getUint32(0);
        const format = header.getUint32(4);
        if (type === 1 && (format === 1 || format === 2)) {
          handler({ type: "preview", data: new Blob([data.slice(8)], { type: format === 2 ? "image/png" : "image/jpeg" }) });
        } else if (type === 4 && format > 0 && 8 + format < data.byteLength) {
          let metadata;
          try { metadata = JSON.parse(new TextDecoder().decode(data.slice(8, 8 + format))); } catch { return; }
          const mime = metadata?.image_type;
          if (mime === "image/png" || mime === "image/jpeg") {
            handler({ type: "preview", data: new Blob([data.slice(8 + format)], { type: mime }), metadata });
          }
        }
      }
    });
    const ready = new Promise(resolve => {
      const timer = setTimeout(() => resolve(false), 2500);
      const finish = value => {
        clearTimeout(timer);
        resolve(value);
      };
      socket.addEventListener("open", () => finish(true), { once: true });
      socket.addEventListener("error", () => finish(false), { once: true });
    });
    return { ready, close: () => socket.close() };
  }

  async function trackHistory(request, id, timeout = 60 * 60 * 1000, stopped) {
    const start = Date.now();
    let failures = 0;
    while (Date.now() - start < timeout) {
      let history;
      try {
        history = await request("/history/" + encodeURIComponent(id));
        failures = 0;
      } catch (error) {
        if (++failures >= 5) throw new Error("Lost contact with ComfyUI. Check its queue before retrying.");
      }
      if (history?.[id]) return history[id];
      if (stopped && await stopped()) return null;
      await delay(800);
    }
    throw new Error("Result wait expired. The submitted job may still be in the ComfyUI queue.");
  }

  class JobProgress {
    constructor(stages) {
      this.stages = stages;
      this.byId = new Map(stages.map(stage => [stage.id, stage]));
      this.completed = new Set();
      this.current = null;
      this.fraction = null;
      this.steps = null;
    }

    update({ type, data }) {
      if (type === "execution_cached") {
        for (const id of data.nodes ?? []) {
          if (this.byId.has(String(id))) this.completed.add(String(id));
        }
      } else if (type === "executing") {
        if (this.current !== null) this.completed.add(this.current);
        const id = String(data.node);
        this.current = this.byId.has(id) ? id : null;
        this.fraction = null;
        this.steps = null;
      } else if (type === "progress" && this.current !== null &&
          (data.node == null || String(data.node) === this.current) &&
          Number.isFinite(data.max) && data.max > 0 && Number.isFinite(data.value)) {
        this.setFraction(data);
      }
    }

    setFraction({ value, max }) {
      this.fraction = Number.isFinite(value) && Number.isFinite(max) && max > 0 ? Math.max(0, Math.min(1, value / max)) : null;
      this.steps = this.fraction !== null && max > 1 && Number.isInteger(value) && Number.isInteger(max) ? `${value}/${max}` : null;
    }

    updateNodeStates(nodes) {
      let running;
      for (const [key, state] of Object.entries(nodes ?? {})) {
        const id = this.byId.has(key) ? key : String(state.display_node_id);
        if (!this.byId.has(id)) continue;
        if (state.state === "finished") this.completed.add(id);
        if (state.state === "running") running = { id, state };
      }
      this.current = running?.id ?? null;
      this.setFraction(running?.state ?? {});
    }

    get stage() { return this.byId.get(this.current); }

    get overall() {
      if (!this.stages.length || (!this.completed.size && this.fraction === null)) return null;
      const fractional = this.stage?.weighted && !this.completed.has(this.current) ? this.fraction ?? 0 : 0;
      return Math.min(0.99, (this.completed.size + fractional) / this.stages.length);
    }
  }
  return { JobProgress, openMonitor, trackHistory };
})();

const ROUTE = "/restore-studio/v04";
const VERSION = "2.05";
const DETAIL_SCALES = [0.25, 0.5, 1];
const PREVIEW_LIMIT = 1024;
const PAGE = 20;
const MAX_RESTORE_COUNT = 20_000;
const DEFAULT_RESTORE_COUNT = MAX_RESTORE_COUNT;
const PREFERENCES = "restore-studio-v04";
const HISTORY_KEY = "restore-studio-v04-history";
const KO = (document.documentElement.lang || navigator.language || "").toLowerCase().startsWith("ko");
const t = (en, ko) => KO ? ko : en;
const expandLabel = t("View Larger", "크게 보기");
const expandHint = t("Double-click to view larger", "더블클릭으로 크게 보기");
const estimatedMouseCursorHeight = 32;
const pointerHintGap = 3;
const restoreCountLabel = t("Images to Restore", "복원할 이미지 수");
const selectionFinishCommand = "FOR.RestoreStudio.FinishSelectedImage";
const selectionFinishLabel = t("Finish Selected Image", "선택 이미지 후처리");
const selectImageHint = t("Select an image to post-process first.", "후처리할 이미지를 먼저 선택하세요.");
const generateLabel = t("Generate Images", "이미지 생성");
const detailSizeLabels = [t("Small 25%", "소 25%"), t("Medium 50%", "중 50%"), t("Large 100%", "대 100%")];
const preferences = {
  root: "output", folder: "", count: DEFAULT_RESTORE_COUNT, recursive: true, live: true,
  previewStages: {}, resultsFolder: "", resumeHistory: false, detailScale: DETAIL_SCALES[1], detailLayout: {}, ...readPreferences(),
};
if (!validRestoreCount(preferences.count)) preferences.count = DEFAULT_RESTORE_COUNT;
preferences.resumeHistory = preferences.resumeHistory === true;

let dialog;
let ui;
let library = [];
let results = [];
let resultSource;
const historyChains = new Map();
const resultOrigins = new Map();
let serverSession;
let sessionRequest;
let reconnecting = false;
let historyRequest;
let historyLoaded = false;
let historyEpoch = 0;
let openingStudio = false;
let gallery = "restored";
const galleryIndices = { restored: 0, generated: 0, results: 0 };
let index = 0;
let page = 0;
let job = null;
let generation = null;
let latestBatch = null;
let restoring = null;
let restoreReport = null;
let stopSupport;
let choosingFolder = false;
let toolbarBusy = false;
const configuredSources = new Map();
let refreshPending = false;
let refreshAgain = false;
let workflowTimer;
let objectInfo;
let previewCapabilities = null;
const previewBitmaps = new Map();
let frameWaiting;
let decodingFrames = false;
let previewSequence = 0;
let detailEnabled = false;
let detailDrag;
let originalVisible = false;
let inspect = false;
let zoom = 1;
let pan = [0, 0];
let drag;
let panelViewport;
let inspectClickTimer;
let context;
let toolboxRevision = 0;
let toastTimer;
let originalHintTime = 0;
const outputSnapshots = new WeakMap();
const preferredOutputs = new WeakMap();
const boundMouseButtons = new WeakSet();
const nativeGalleryViews = new WeakMap();
const nativeGalleryCanvases = new WeakSet();

const graph = () => app.rootGraph || app.graph;
const workflowKey = () => app.extensionManager?.workflow?.activeWorkflow || graph();
const outputList = () => gallery === "results" ? results : gallery === "generated" ? generatedFiles() : library;
const fileKey = file => JSON.stringify([file?.type, file?.type === "studio" ? file.root : "", file?.subfolder || "", file?.filename]);

function readPreferences() {
  try { return JSON.parse(localStorage.getItem(PREFERENCES)) || {}; } catch { return {}; }
}

function storePreferences() {
  try { localStorage.setItem(PREFERENCES, JSON.stringify(preferences)); } catch { /* Browser storage unavailable. */ }
}

function historyFor(file) {
  if (!file) return undefined;
  const key = fileKey(file);
  return historyChains.get(resultOrigins.get(key) ?? key);
}

function rememberResults(source, files) {
  const original = historyFor(source)?.source ?? source;
  const key = fileKey(original);
  let chain = historyChains.get(key);
  if (!chain) {
    chain = { source: original, results: [] };
    historyChains.set(key, chain);
  }
  for (const file of files) {
    const resultKey = fileKey(file);
    if (resultOrigins.has(resultKey)) continue;
    chain.results.push(file);
    resultOrigins.set(resultKey, key);
  }
  return chain;
}

function useHistory(chain) {
  results = chain.results;
  resultSource = chain.source;
  gallery = "results";
  originalVisible = false;
  index = results.length - 1;
  galleryIndices.results = index;
}

function savedHistory() {
  try {
    const data = JSON.parse(localStorage.getItem(HISTORY_KEY));
    const valid = file => typeof file?.filename === "string" && ["input", "output", "studio"].includes(file.type);
    return Array.isArray(data) ? data.filter(chain => valid(chain?.source) && Array.isArray(chain?.results))
      .map(chain => ({ source: chain.source, results: chain.results.filter(valid) })) : [];
  } catch { return []; }
}

function storeHistory(source, resultsToSave) {
  if (!preferences.resumeHistory) return true;
  if (source.type === "temp") return true;
  const saved = new Map(savedHistory().map(chain => [fileKey(chain.source), chain]));
  const key = fileKey(source);
  const files = new Map((saved.get(key)?.results ?? []).map(file => [fileKey(file), file]));
  for (const file of resultsToSave) if (file.type !== "temp") files.set(fileKey(file), file);
  if (!files.size) return true;
  saved.delete(key);
  saved.set(key, { source, results: [...files.values()] });
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify([...saved.values()]));
    return true;
  } catch {
    return false;
  }
}

function disableHistoryResume() {
  try { localStorage.removeItem(HISTORY_KEY); }
  catch {
    showStatus(t("Could not delete the saved history.", "저장된 이력을 삭제하지 못했습니다."), true);
    return;
  }
  historyEpoch++;
  historyLoaded = true;
  preferences.resumeHistory = ui.resumeHistory.checked = false;
  storePreferences();
}

async function restoreSavedHistory() {
  if (!preferences.resumeHistory || historyLoaded) return;
  if (historyRequest) {
    await historyRequest;
    if (historyLoaded || !preferences.resumeHistory) return;
  }
  const session = serverSession;
  const epoch = historyEpoch;
  const load = async () => {
    const saved = savedHistory();
    const files = [...new Map(saved.flatMap(chain => [chain.source, ...chain.results])
      .map(file => [fileKey(file), file])).values()];
    const available = new Set();
    for (let start = 0; start < files.length; start += 128) {
      const batch = files.slice(start, start + 128);
      const indices = await request(ROUTE + "/history-files", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(batch),
      });
      for (const index of indices) if (batch[index]) available.add(fileKey(batch[index]));
    }
    if (!preferences.resumeHistory || session !== serverSession || epoch !== historyEpoch) return;
    let latest;
    for (const chain of saved) {
      const found = chain.results.filter(file => available.has(fileKey(file)));
      if (!found.length || !available.has(fileKey(chain.source))) continue;
      latest = rememberResults(chain.source, found);
      const selected = results === latest.results ? results[index] : undefined;
      const ordered = new Map([...found, ...latest.results].map(file => [fileKey(file), file]));
      latest.results.splice(0, latest.results.length, ...ordered.values());
      if (selected) index = galleryIndices.results = latest.results.indexOf(selected);
    }
    historyLoaded = true;
    if (latest && !resultSource && !displayedFile()) {
      useHistory(latest);
      resetZoom();
      renderGallery();
    } else renderGallery();
  };
  historyRequest = load();
  try { await historyRequest; } finally { historyRequest = undefined; }
}

async function refreshServerSession() {
  if (sessionRequest) return sessionRequest;
  sessionRequest = (async () => {
    const options = await request(ROUTE + "/preview-options", { cache: "no-store" });
    const changed = serverSession && serverSession !== options.session;
    serverSession = options.session;
    previewCapabilities = options;
    reconnecting = false;
    if (changed) {
      stopSupport = undefined;
      latestBatch = null;
      galleryIndices.generated = 0;
      historyChains.clear();
      resultOrigins.clear();
      historyLoaded = false;
      results = [];
      resultSource = undefined;
      originalVisible = false;
      gallery = "restored";
      index = galleryIndices.restored;
      galleryIndices.results = 0;
      if (ui) {
        closeContextMenu();
        if (ui.info.open) ui.info.close();
        clearPreview();
        resetZoom();
        renderGallery();
      }
    }
  })();
  try { await sessionRequest; } finally { sessionRequest = undefined; }
}

function element(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
    else if (key === "text") node.textContent = value;
    else if (key === "className") node.className = value;
    else if (key in node && key !== "role") node[key] = value;
    else node.setAttribute(key, value);
  }
  node.append(...children);
  return node;
}

const button = (text, action, props) => element("button", { type: "button", text, onclick: action, ...props });
const label = (text, input) => element("label", {}, element("span", { text }), input);
const icon = (text, title, action) => button(text, action, { title, "aria-label": title });
const on = (node, event, fn, options) => node.addEventListener(event, fn, options);

function validRestoreCount(count) {
  return Number.isInteger(count) && count >= 1 && count <= MAX_RESTORE_COUNT;
}

function restoreCountInput(className = "") {
  const input = element("input", { className: `vf-restore-count ${className}`, type: "number", min: 1,
    max: MAX_RESTORE_COUNT, step: 1, value: preferences.count, required: true,
    title: restoreCountLabel, "aria-label": restoreCountLabel });
  on(input, "input", () => {
    if (!validRestoreCount(input.valueAsNumber)) return;
    preferences.count = input.valueAsNumber;
    storePreferences();
    for (const other of document.querySelectorAll(".vf-restore-count")) {
      if (other !== input) other.value = preferences.count;
    }
  });
  for (const type of ["keydown", "keyup"]) {
    on(input, type, event => {
      if (event.key === "Enter") event.preventDefault();
      event.stopPropagation();
    });
  }
  return input;
}

function checkedRestoreCount(input) {
  const count = input?.valueAsNumber ?? preferences.count;
  if (validRestoreCount(count)) return count;
  const limit = MAX_RESTORE_COUNT.toLocaleString(KO ? "ko-KR" : "en-US");
  throw new Error(t(`Enter a whole number from 1 to ${limit}.`, `1~${limit} 사이의 정수를 입력하세요.`));
}

function requireMouseClick(control) {
  if (boundMouseButtons.has(control)) return;
  boundMouseButtons.add(control);
  on(control, "click", event => {
    if (event.detail > 0 && (!event.pointerType || event.pointerType === "mouse")) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
}

async function request(path, options) {
  const response = await api.fetchApi(path, options);
  if (!response.ok) {
    const text = await response.text();
    try {
      const value = JSON.parse(text);
      const message = value.error?.message || value.error || response.statusText;
      const detail = Object.values(value.node_errors || {}).flatMap(item => item.errors || [])
        .map(item => item.details || item.message).filter(Boolean).join(" · ");
      throw new Error([message, detail].filter(Boolean).join(" · "));
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      throw new Error(text || response.statusText || String(response.status));
    }
  }
  return response.json();
}

function imageUrl(file, thumb = false) {
  return api.apiURL(ROUTE + "/image?" + new URLSearchParams({
    type: file.type, root: file.root || "", subfolder: file.subfolder || "", filename: file.filename, thumb: thumb ? "1" : "0",
  }));
}

function showStatus(message, error = false) {
  if (!dialog?.open) {
    const toast = app.extensionManager?.toast;
    if (toast?.add) toast.add({ severity: error ? "error" : "info", summary: "Visual Finisher", detail: message, life: 4500 });
    else if (error) window.alert(message);
    return;
  }
  ui.status.textContent = message;
  ui.status.dataset.error = error ? "true" : "false";
  clearTimeout(toastTimer);
  if (!error && !job) {
    toastTimer = setTimeout(() => {
      if (!job && ui.status.textContent === message) ui.status.textContent = "";
    }, 8000);
  }
}

function showError(error) {
  showStatus(error.message || String(error), true);
}

function watch(action) {
  return (...args) => {
    try { Promise.resolve(action(...args)).catch(showError); } catch (error) { showError(error); }
  };
}

function outputSnapshot(workflowGraph, targetId) {
  if (!workflowGraph || !targetId) return null;
  if (!outputSnapshots.has(workflowGraph)) outputSnapshots.set(workflowGraph, new Map());
  const outputs = outputSnapshots.get(workflowGraph);
  if (!outputs.has(targetId)) outputs.set(targetId, {});
  return outputs.get(targetId);
}

function nativeFiles(workflowGraph = context?.graph, targetId = context?.target?.id) {
  if (workflowGraph !== graph()) return [];
  const snapshot = outputSnapshot(workflowGraph, targetId);
  if (!snapshot) return [];
  const files = app.nodeOutputs?.[targetId]?.images;
  if (Array.isArray(files)) {
    const keys = JSON.stringify(files.map(fileKey));
    if (keys !== snapshot.published) {
      snapshot.generated = files.filter(file => file?.filename && ["output", "temp", "input"].includes(file.type));
    }
  }
  return snapshot.generated ?? [];
}

function outputNode(workflowGraph, targetId) {
  return workflowGraph?.getNodeById?.(targetId) ?? workflowGraph?.getNodeById?.(Number(targetId));
}

function bindNativeGalleryCanvas(canvas) {
  if (nativeGalleryCanvases.has(canvas)) return;
  nativeGalleryCanvases.add(canvas);
  let firstImage;
  function expandedImage(event) {
    const graphCanvas = app.canvas;
    const current = graphCanvas?.graph;
    if (canvas !== graphCanvas?.canvas || !current) return null;
    const rect = canvas.getBoundingClientRect();
    const ds = graphCanvas.ds;
    const [x, y] = graphCanvas.convertEventToCanvasOffset?.(event) ?? (ds?.scale && ds.offset
      ? [(event.clientX - rect.left) / ds.scale - ds.offset[0], (event.clientY - rect.top) / ds.scale - ds.offset[1]]
      : graphCanvas.graph_mouse ?? []);
    const node = current.getNodeOnPos?.(x, y, graphCanvas.visible_nodes) ??
      (current.nodes ?? current._nodes)?.findLast(candidate => candidate.isPointInside?.(x, y));
    const view = nativeGalleryViews.get(node);
    if (node?.imageIndex == null || !view?.isCurrent() || !view.geometry) return null;
    const { width, top, height, images } = view.geometry;
    const image = images[node.imageIndex];
    if (!image?.naturalWidth || !image.naturalHeight) return null;
    const imageHeight = height - (app.ui?.settings?.getSettingValue?.("Comfy.Node.AllowImageSizeDraw", true) ? 15 : 0);
    if (!(imageHeight > 0)) return null;
    const scale = Math.min(width / image.naturalWidth, imageHeight / image.naturalHeight, 1);
    const w = image.naturalWidth * scale;
    const h = image.naturalHeight * scale;
    const left = (width - w) / 2;
    const upper = top + (imageHeight - h) / 2;
    const lx = x - node.pos[0];
    const ly = y - node.pos[1];
    if (lx >= width - 40 && lx <= width - 10 && ly >= top + 10 && ly <= top + 40) return null;
    if (lx < left || lx > left + w || ly < upper || ly > upper + h) return null;
    return { node, image };
  }
  // Remember the state of the first click so opening a thumbnail cannot immediately close it.
  on(canvas, "mousedown", event => {
    if (event.button === 0 && event.detail === 1) firstImage = expandedImage(event);
  }, true);
  on(canvas, "dblclick", event => {
    const expanded = expandedImage(event);
    if (!expanded || expanded.node !== firstImage?.node || expanded.image !== firstImage.image) return;
    firstImage = null;
    event.preventDefault();
    event.stopImmediatePropagation();
    expanded.node.imageIndex = null;
    expanded.node.pointerDown = null;
    expanded.node.overIndex = null;
    expanded.node.setDirtyCanvas?.(true, true);
  }, true);
}

function bindNativeGallery(node, isCurrent) {
  const existing = nativeGalleryViews.get(node);
  if (existing) {
    existing.isCurrent = isCurrent;
    existing.geometry = null;
    return;
  }
  const widget = node.widgets?.find(candidate => candidate.type === "custom" && candidate.serialize === false &&
    candidate.options?.surfaces?.canvas === "shown" && candidate.options?.surfaces?.vueNode === "never" &&
    typeof candidate.drawWidget === "function");
  const view = { isCurrent, geometry: null };
  const draw = (ctx, width, top, height, images, deferred) => {
    if (ctx.canvas !== app.canvas?.canvas || !view.isCurrent() || !(images?.length > 1) ||
        ![width, top, height].every(Number.isFinite) || width < 40 || height < 40) return;
    view.geometry = { width, top, height, images };
    bindNativeGalleryCanvas(ctx.canvas);
    if (node.imageIndex == null) return;
    const x = width - 40;
    const y = top + 10;
    const transform = ctx.getTransform();
    const drawClose = () => {
      if (node.imageIndex == null || !view.isCurrent()) return;
      ctx.save();
      ctx.setTransform(transform);
      ctx.fillStyle = "#315a9f";
      ctx.beginPath();
      ctx.roundRect(x, y, 30, 30, 4);
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x + 9, y + 9);
      ctx.lineTo(x + 21, y + 21);
      ctx.moveTo(x + 21, y + 9);
      ctx.lineTo(x + 9, y + 21);
      ctx.stroke();
      ctx.restore();
    };
    if (deferred) queueMicrotask(drawClose);
    else drawClose();
  };
  if (widget) {
    const original = widget.drawWidget;
    widget.drawWidget = function (ctx, options) {
      original.call(this, ctx, options);
      draw(ctx, options.width, this.y, this.computedHeight, options.previewImages ?? node.imgs, true);
    };
  } else if (typeof node.onDrawBackground === "function") {
    const original = node.onDrawBackground;
    node.onDrawBackground = function (ctx, ...args) {
      original.call(this, ctx, ...args);
      const top = node.imageRects?.[0]?.[1];
      draw(ctx, node.size[0], top, node.size[1] - top, node.imgs, false);
    };
  } else return;
  nativeGalleryViews.set(node, view);
}

function syncNative(files, targetId, workflowGraph, references = files, source) {
  if (!files.length || !targetId || workflowGraph !== graph()) return;
  const node = outputNode(workflowGraph, targetId);
  if (!node || node.graph !== workflowGraph) return;
  nativeFiles(workflowGraph, targetId);
  const snapshot = outputSnapshot(workflowGraph, targetId);
  snapshot.published = JSON.stringify(files.map(fileKey));
  snapshot.references = new Map(files.map((file, i) => [fileKey(file), references[i]]));
  if (source) {
    snapshot.originals = new Map(files.flatMap((file, i) =>
      [[fileKey(file), source], [fileKey(references[i]), source]]));
  }
  const output = { ...app.nodeOutputs?.[targetId], images: files };
  app.nodeOutputs = { ...app.nodeOutputs, [targetId]: output };
  node.imgs = undefined;
  node.imageIndex = files.length === 1 ? 0 : null;
  node.onExecuted?.(output);
  if (!source && files.length > 1) {
    const published = snapshot.published;
    bindNativeGallery(node, () => {
      const current = app.nodeOutputs?.[targetId]?.images;
      return node.graph === workflowGraph && graph() === workflowGraph && snapshot.published === published &&
        (current === files || (current?.length === files.length && JSON.stringify(current.map(fileKey)) === published));
    });
  }
  node.setDirtyCanvas?.(true, true);
}

async function canvasPreviews(files, skipUnavailable = false) {
  const external = files.filter(file => file.type === "studio");
  if (!external.length) return files;
  const previews = [];
  for (let start = 0; start < external.length; start += PAGE) {
    const { images } = await request(ROUTE + "/native-images", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ images: external.slice(start, start + PAGE), skip_unavailable: skipUnavailable }),
    });
    previews.push(...images);
  }
  let index = 0;
  return files.map(file => file.type === "studio" ? previews[index++] : file);
}

async function refreshWorkflow(preferred = context) {
  if (refreshPending) { refreshAgain = true; return; }
  refreshPending = true;
  try {
    const current = graph();
    const workflow = workflowKey();
    const snapshot = await app.graphToPrompt(current);
    if (current !== graph() || workflow !== workflowKey()) { refreshAgain = true; return; }
    if (!dialog.open) return;
    const prompt = snapshot.output || {};
    const targets = discover(prompt);
    const oldTarget = context?.target?.id;
    const sameGraph = context?.graph === current && context.workflowKey === workflow;
    const previousWorkflow = context?.workflowKey ?? preferred?.workflowKey;
    const manual = workflow && preferredOutputs.get(workflow);
    if (manual && !targets.some(candidate => candidate.id === manual)) preferredOutputs.delete(workflow);
    const target = choosePanelTarget(prompt, targets, canvasSelectionIds(current),
      preferred?.workflowKey === workflow ? preferred.target?.id : undefined, manual);
    context = { graph: current, target, prompt, workflow: snapshot.workflow, workflowKey: workflow,
      baseFreeUId: findBaseFreeU(prompt, target), batchSizeId: batchSizeNode(prompt, target) };
    const options = JSON.stringify(targets.map(({ id, label, boundary }) => [id, label, Boolean(boundary)]));
    if (options !== ui.target.dataset.options) {
      ui.target.replaceChildren(...targets.map(({ id, label, boundary }) => element("option", {
        value: id, text: boundary ? label : `${label} · ${t("No post-processing connection", "후처리 미연결")}`,
      })));
      if (!targets.length) ui.target.append(element("option", { value: "", text: t("No image output", "이미지 출력 없음") }));
      ui.target.dataset.options = options;
    }
    ui.target.hidden = targets.length < 2;
    ui.target.value = target?.id ?? "";
    if (previousWorkflow && previousWorkflow !== workflow && gallery !== "restored" && !job) {
      changeGallery("restored");
    }
    if (!sameGraph || oldTarget !== target?.id) {
      ui.features.dataset.signature = "";
      renderGallery();
    }
    renderControls();
  } catch (error) {
    context = null;
    ui.target.hidden = true;
    renderControls();
    if (!job) showError(error);
  } finally {
    refreshPending = false;
    if (refreshAgain) {
      refreshAgain = false;
      if (dialog.open) queueMicrotask(refreshWorkflow);
    }
  }
}

function setImage(file) {
  if (!file) {
    hideImageHint();
    ui.image.hidden = true;
    ui.image.removeAttribute("src");
    ui.empty.textContent = gallery === "generated" ? t("The completed batch will appear here.", "완료된 생성 배치가 여기에 표시됩니다.") :
      t("Restore saved images or load generated images.", "저장된 이미지를 복원하거나 생성 이미지를 불러오세요.");
    ui.empty.hidden = false;
    return;
  }
  const next = imageUrl(file);
  if (ui.image.getAttribute("src") !== next) {
    hideImageHint();
    ui.image.src = next;
  }
  ui.image.hidden = false;
  ui.empty.hidden = true;
}

function displayedFile() {
  if (reconnecting && gallery === "results") return undefined;
  return gallery === "results" && originalVisible ? resultSource : outputList()[index];
}

function resetZoom() {
  clearTimeout(inspectClickTimer);
  zoom = 1;
  pan = [0, 0];
  applyZoom();
}

function applyZoom() {
  ui.image.style.transform = zoom === 1 && !pan[0] && !pan[1] ? "" :
    `translate(${pan[0]}px, ${pan[1]}px) scale(${zoom})`;
  ui.image.classList.toggle("rs-zoomed", zoom > 1);
}

function hideImageHint() {
  if (!ui?.pointerHint) return;
  ui.pointerHint.classList.remove("rs-hint-visible");
  ui.expandHelp.classList.remove("rs-hint-visible");
}

function showImageHint(event) {
  if (event.pointerType !== "mouse" || inspect || job || drag || event.buttons || !ui.image.naturalWidth) {
    hideImageHint();
    return;
  }
  const frame = ui.stageFrame.getBoundingClientRect();
  const image = ui.image.getBoundingClientRect();
  const x = event.clientX;
  const y = event.clientY + estimatedMouseCursorHeight + pointerHintGap;
  const inset = ui.pointerHint.offsetWidth / 2;
  const inside = x - inset >= Math.max(frame.left, image.left) &&
    x + inset <= Math.min(frame.right, image.right) &&
    y + ui.pointerHint.offsetHeight <= Math.min(frame.bottom, image.bottom);
  ui.expandHelp.classList.add("rs-hint-visible");
  ui.pointerHint.style.left = `${x - frame.left}px`;
  ui.pointerHint.style.top = `${y - frame.top}px`;
  ui.pointerHint.classList.toggle("rs-hint-visible", inside);
}

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

function previewGeometry() {
  const frame = ui.stageFrame.getBoundingClientRect();
  const image = ui.image.getBoundingClientRect();
  if (!frame.width || !frame.height) return null;
  const visible = !ui.image.hidden && ui.image.naturalWidth && image.width && image.height;
  if (!visible) return { frame, image: frame };
  const width = image.width / zoom;
  const height = image.height / zoom;
  return { frame, image: {
    width, height,
    left: image.left + (image.width - width) / 2 - pan[0],
    top: image.top + (image.height - height) / 2 - pan[1],
  } };
}

function placePreview(figure, left, top, width, height) {
  Object.assign(figure.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` });
}

function positionPreview() {
  const geometry = previewGeometry();
  if (!geometry) return;
  const { frame, image } = geometry;
  const left = image.left - frame.left;
  const top = image.top - frame.top;
  if (!ui.preview.hidden) placePreview(ui.preview, left, top, image.width * 0.2, image.height * 0.2);
  if (ui.detailPreview.hidden) return;
  const layout = preferences.detailLayout;
  const scale = layout.scale ?? preferences.detailScale;
  const aspect = image.height / image.width;
  const width = Math.min(frame.width, frame.height / aspect, image.width * scale);
  const height = width * aspect;
  const x = preferences.detailScale === 1 && layout.scale == null ? left : (layout.x ?? left / frame.width) * frame.width;
  const y = preferences.detailScale === 1 && layout.scale == null ? top : (layout.y ?? top / frame.height) * frame.height;
  placePreview(ui.detailPreview, clamp(x, 0, frame.width - width), clamp(y, 0, frame.height - height), width, height);
}

function bindDetailGesture(handle, resize) {
  on(handle, "pointerdown", event => {
    if (event.button !== 0 || ui.detailPreview.hidden) return;
    const geometry = previewGeometry();
    if (!geometry) return;
    const box = ui.detailPreview.getBoundingClientRect();
    event.preventDefault();
    handle.setPointerCapture(event.pointerId);
    detailDrag = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, ...geometry, box };
  });
  on(handle, "pointermove", event => {
    if (detailDrag?.pointerId !== event.pointerId || ui.detailPreview.hidden) return;
    const { x, y, frame, image, box } = detailDrag;
    const dx = event.clientX - x;
    const dy = event.clientY - y;
    if (!dx && !dy) return;
    const aspect = box.width / box.height;
    const left = box.left - frame.left;
    const top = box.top - frame.top;
    const maxWidth = Math.min(frame.width - left, (frame.height - top) * aspect);
    const delta = Math.abs(dx) >= Math.abs(dy * aspect) ? dx : dy * aspect;
    const layout = preferences.detailLayout;
    if (resize) {
      layout.scale = clamp(box.width + delta, Math.min(76, maxWidth), maxWidth) / image.width;
      layout.x = left / frame.width;
      layout.y = top / frame.height;
    } else {
      if (preferences.detailScale === 1 && layout.scale == null) layout.scale = box.width / image.width;
      layout.x = clamp(left + dx, 0, frame.width - box.width) / frame.width;
      layout.y = clamp(top + dy, 0, frame.height - box.height) / frame.height;
    }
    updatePreviewControls();
    positionPreview();
  });
  on(handle, "lostpointercapture", () => {
    if (detailDrag) storePreferences();
    detailDrag = null;
  });
}

function renderDetailWindow() {
  ui.detailPreview.hidden = !detailEnabled || !preferences.live || inspect;
  positionPreview();
}

function clearPreview() {
  ++previewSequence;
  frameWaiting = null;
  for (const bitmap of previewBitmaps.values()) bitmap.close();
  previewBitmaps.clear();
  ui.preview.hidden = true;
  ui.detailCanvas.hidden = true;
  ui.detailPreview.classList.add("rs-preview-waiting");
  for (const canvas of [ui.previewCanvas, ui.detailCanvas]) canvas.width = canvas.height = 1;
  ui.previewPixels.textContent = "";
  ui.detailPixels.textContent = "";
  renderDetailWindow();
}

function drawPreview(detail) {
  const bitmap = previewBitmaps.get(detail);
  if (!bitmap) return;
  const { width, height } = bitmap;
  const scale = Math.min(1, PREVIEW_LIMIT / Math.max(width, height));
  const canvas = detail ? ui.detailCanvas : ui.previewCanvas;
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  (detail ? ui.detailPixels : ui.previewPixels).textContent = `${canvas.width} × ${canvas.height}`;
  canvas.hidden = false;
  if (detail) ui.detailPreview.classList.remove("rs-preview-waiting");
  else ui.preview.hidden = false;
  renderDetailWindow();
}

async function decodePreview(frame, detail) {
  frameWaiting = { frame, detail, sequence: previewSequence };
  if (decodingFrames) return;
  decodingFrames = true;
  try {
    while (frameWaiting) {
      const next = frameWaiting;
      frameWaiting = null;
      let bitmap;
      try { bitmap = await createImageBitmap(next.frame); } catch { continue; }
      if (next.sequence !== previewSequence || !dialog.open) {
        bitmap.close();
        continue;
      }
      previewBitmaps.get(next.detail)?.close();
      previewBitmaps.set(next.detail, bitmap);
      drawPreview(next.detail);
    }
  } finally {
    decodingFrames = false;
  }
}

function updatePreviewControls() {
  const preset = DETAIL_SCALES.indexOf(preferences.detailScale);
  const custom = preferences.detailLayout.scale != null;
  ui.detailScale.disabled = !preferences.live || !detailEnabled;
  ui.detailScale.value = preset;
  ui.detailScale.setAttribute("aria-valuetext", custom ? t("Custom size", "사용자 지정 크기") : detailSizeLabels[preset]);
  ui.detailScale.dataset.custom = String(custom);
  ui.detailSizeState.textContent = custom ? t("Custom size", "사용자 지정 크기") : "";
  ui.detailControls.hidden = !detailEnabled;
  ui.previewNotice.hidden = !preferences.live;
  const max = previewCapabilities?.max_size;
  ui.previewNotice.textContent = max > 0 && max < PREVIEW_LIMIT ? t(
    `Preview limit: ${max} px in your ComfyUI settings.`,
    `현재 ComfyUI 프리뷰 설정 상한은 ${max}px입니다.`
  ) : t("Up to 1024 px, depending on ComfyUI’s preview settings.", "ComfyUI 프리뷰 설정에 따라 최대 1024px로 표시됩니다.");
}

function curvedArrow(forward) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", "M8 4 3 9l5 5M3 9h12a5 5 0 0 1 0 10h-3");
  if (forward) path.setAttribute("transform", "translate(24 0) scale(-1 1)");
  svg.append(path);
  return svg;
}

function renderGallery() {
  const list = outputList();
  const paused = reconnecting && gallery === "results";
  index = Math.max(0, Math.min(list.length - 1, index));
  galleryIndices[gallery] = index;
  page = Math.floor(index / PAGE);
  const thumbnails = paused ? [] : list.slice(page * PAGE, page * PAGE + PAGE);
  ui.thumbnails.replaceChildren(...thumbnails.map((file, offset) => {
    const selected = !originalVisible && index === page * PAGE + offset;
    const thumbnail = element("img", { alt: "", loading: "lazy", decoding: "async", src: imageUrl(file, true) });
    const control = button("", () => selectIndex(page * PAGE + offset, true), {
      className: "rs-thumb", disabled: Boolean(job), title: file.filename, "aria-label": file.filename, "aria-pressed": String(selected),
      tabIndex: selected ? 0 : -1,
    });
    control.append(thumbnail);
    return control;
  }));
  ui.countText.textContent = gallery === "results" && list.length
    ? originalVisible ? t("Original", "원본") : t(`Result ${index + 1} / ${list.length}`, `결과 ${index + 1} / ${list.length}`)
    : list.length ? `${index + 1} / ${list.length}` : "0";
  ui.countText.hidden = ui.pageText.hidden = paused;
  const pages = Math.ceil(list.length / PAGE);
  const navigationLocked = Boolean(job || paused);
  if (ui.pageInput) {
    ui.pageInput.hidden = paused || !pages;
    ui.pageInput.disabled = navigationLocked;
    ui.pageInput.max = pages || 1;
    if (document.activeElement !== ui.pageInput) ui.pageInput.value = pages ? page + 1 : "";
    ui.pageText.textContent = pages ? `/ ${pages}` : "";
  }
  ui.before.disabled = navigationLocked || index <= 0;
  ui.after.disabled = navigationLocked || !list.length || (!originalVisible && index >= list.length - 1);
  ui.prevPage.disabled = navigationLocked || page <= 0;
  ui.nextPage.disabled = navigationLocked || page >= pages - 1;
  if (ui.firstPage) ui.firstPage.disabled = ui.prevPage.disabled;
  if (ui.lastPage) ui.lastPage.disabled = ui.nextPage.disabled;
  ui.restoreTab.setAttribute("aria-pressed", String(gallery === "restored"));
  ui.generatedTab?.setAttribute("aria-pressed", String(gallery === "generated"));
  ui.resultTab.setAttribute("aria-pressed", String(gallery === "results"));
  ui.restoreTab.disabled = Boolean(job);
  ui.resultTab.disabled = Boolean(job) || (gallery === "results" ? !results.length : !historyFor(list[index] ?? resultSource));
  ui.capture.disabled = nativeFiles().length === 0 || Boolean(job || restoring || generation);
  const canCompare = !paused && gallery === "results" && Boolean(resultSource && list[index]);
  ui.compareBefore.disabled = !canCompare || Boolean(job) || originalVisible;
  ui.compareAfter.disabled = !canCompare || Boolean(job) || (!originalVisible && index === list.length - 1);
  ui.compareBefore.closest?.(".rs-comparison")?.classList.toggle("rs-comparison-ready", canCompare);
  ui.inspect.disabled = !displayedFile() || Boolean(job);
  if (ui.inspect.disabled) hideImageHint();
  if (ui.zoomFit) {
    ui.zoomFit.disabled = ui.inspect.disabled;
    ui.zoom.disabled = ui.inspect.disabled;
  }
  ui.save.disabled = !displayedFile() || Boolean(job);
  setImage(displayedFile());
  renderControls();
}

function selectIndex(next, focusThumbnail = false) {
  if (job || (reconnecting && gallery === "results") || !outputList().length) return;
  index = next;
  originalVisible = false;
  resetZoom();
  renderGallery();
  const selected = ui.thumbnails.querySelector('[aria-pressed="true"]');
  if (focusThumbnail) selected?.focus({ preventScroll: true });
  if (!inspect) selected?.scrollIntoView({ block: "nearest", inline: "nearest" });
}

function goToPage(next, focusThumbnail = false) {
  const pages = Math.ceil(outputList().length / PAGE);
  if (!pages || !Number.isInteger(next)) return;
  const destination = Math.max(0, Math.min(pages - 1, next));
  if (destination !== page) selectIndex(destination * PAGE, focusThumbnail);
}

function stepGallery(direction, focusThumbnail = false) {
  if (originalVisible && direction < 0) return;
  selectIndex(originalVisible ? 0 : index + direction, focusThumbnail);
}

function changeGallery(next, selection = galleryIndices[next]) {
  if (job || (next === "results" && !results.length)) return;
  gallery = next;
  if (outputList().length) selectIndex(selection);
  else {
    originalVisible = false;
    index = 0;
    resetZoom();
    renderGallery();
  }
}

function showComparison(before) {
  if (job || reconnecting || gallery !== "results" || !resultSource || !results[index]) return;
  if (before && !originalVisible && index === 0) {
    originalVisible = true;
    resetZoom();
    renderGallery();
  } else if (before && !originalVisible) selectIndex(index - 1);
  else if (!before && originalVisible) selectIndex(0);
  else if (!before && index < results.length - 1) selectIndex(index + 1);
}

function canvasSelectionIds(workflowGraph) {
  const canvas = app.canvas;
  if (canvas?.graph && canvas.graph !== workflowGraph) return new Set();
  const selection = canvas?.selectedItems ?? Object.values(canvas?.selected_nodes ?? {});
  return new Set(Array.from(selection, node => String(node.id)));
}

async function canvasTarget(requireBoundary = false, selection) {
  const workflowGraph = graph();
  const workflow = workflowKey();
  if (!workflowGraph) throw new Error(t("Open a workflow first.", "워크플로우를 먼저 여세요."));
  const snapshot = await app.graphToPrompt(workflowGraph);
  if (workflowGraph !== graph() || workflow !== workflowKey()) {
    throw new Error(t("The workflow changed.", "워크플로우가 변경되었습니다."));
  }
  const targets = discover(snapshot.output || {});
  const selectedIds = selection ?? canvasSelectionIds(workflowGraph);
  const selected = targets.filter(target => selectedIds.has(target.id));
  const candidates = selected.length ? selected : requireBoundary ? targets.filter(target => hasImageStage(snapshot.output, target)) : targets;
  if (!candidates.length) {
    throw new Error(requireBoundary ?
      t("Connect Visual Finisher · Base Image to a post-processing path ending in Save Image or Preview Image.",
        "Visual Finisher · Base Image를 연결하고 후처리 결과를 Save Image 또는 Preview Image로 보내세요.") :
      t("Add a connected Save Image or Preview Image node.", "연결된 Save Image 또는 Preview Image 노드가 필요합니다."));
  }
  if (candidates.length !== 1) {
    throw new Error(t("Select one Save Image or Preview Image node.", "Save Image 또는 Preview Image 노드 하나를 선택하세요."));
  }
  const [target] = candidates;
  if (requireBoundary && !hasImageStage(snapshot.output, target)) {
    throw new Error(t("The selected output needs a Base Image connection and a post-processing stage.",
      "선택한 결과 노드에 Base Image와 후처리 단계를 연결하세요."));
  }
  const node = outputNode(workflowGraph, target.id);
  if (node?.graph !== workflowGraph) throw new Error(t("The output node is unavailable.", "결과 노드를 사용할 수 없습니다."));
  return { workflowGraph, target, node, snapshot };
}

function canvasImage({ workflowGraph, target, node }, allowUnselected = false) {
  const files = app.nodeOutputs?.[target.id]?.images ?? [];
  if (!files.length) throw new Error(t("Restore or generate an image first.", "이미지를 먼저 복원하거나 생성하세요."));
  const file = canvasImageFile(node, files);
  if (!file?.filename) {
    if (allowUnselected) return null;
    throw new Error(t("Click an image in the output node first.", "결과 노드에서 이미지 한 장을 먼저 클릭하세요."));
  }
  const snapshot = outputSnapshot(workflowGraph, target.id);
  const key = fileKey(file);
  const published = JSON.stringify(files.map(fileKey)) === snapshot.published;
  const source = published ? snapshot.references?.get(key) ?? file : file;
  return { source, original: snapshot.originals?.get(fileKey(source)) ?? source };
}

function selectedCanvasOutput() {
  const selection = app.canvas?.selectedItems;
  if (selection?.size !== 1) return null;
  const [node] = selection;
  const type = node?.comfyClass ?? node?.type;
  return node?.graph === graph() && (type === "SaveImage" || type === "PreviewImage") ? node : null;
}

function canvasImageFile(node, files = app.nodeOutputs?.[node?.id]?.images ?? []) {
  return node && files[files.length === 1 ? 0 : node.imageIndex];
}

function toolbarAction(action) {
  return watch(async () => {
    if (job || restoring || choosingFolder || toolbarBusy) return;
    toolbarBusy = true;
    try { await action(); } finally { toolbarBusy = false; }
  });
}

async function displayCanvasPage(output, session, pageNumber) {
  const { workflowGraph, target } = output;
  const start = pageNumber * PAGE;
  const references = session.files.slice(start, start + PAGE);
  if (!references.length || pageNumber < 0) {
    showStatus(t("No more pages.", "이동할 페이지가 없습니다."));
    return false;
  }
  const previews = session.previews.get(pageNumber) ?? await canvasPreviews(references);
  if (workflowGraph !== graph() || session.workflow !== workflowKey() ||
      outputNode(workflowGraph, target.id) !== output.node || output.node?.graph !== workflowGraph) {
    throw new Error(t("The workflow or output node changed.", "워크플로우 또는 결과 노드가 변경되었습니다."));
  }
  syncNative(previews, target.id, workflowGraph, references);
  session.previews.set(pageNumber, previews);
  session.page = pageNumber;
  library = session.files;
  if (ui) changeGallery("restored", start);
  else galleryIndices.restored = index = start;
  return true;
}

function missingRestoreImages() {
  return t("No saved images were found. Check the folder.", "폴더에 저장된 이미지가 없습니다. 폴더를 확인하세요.");
}

async function readRestoreImages(params, receive) {
  const response = await api.fetchApi(ROUTE + "/images?" + new URLSearchParams({ ...params, progress: "1" }));
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    if (error.code === "restore_folder") return;
    throw new Error(error.error || response.statusText);
  }
  if (!response.headers.get("content-type")?.includes("application/x-ndjson")) {
    receive((await response.json()).images);
    return;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let complete = false;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      const lines = (buffer + decoder.decode(value, { stream: true })).split("\n");
      buffer = lines.pop();
      for (const line of lines) {
        if (!line) continue;
        const batch = JSON.parse(line);
        if (batch.images) receive(batch.images);
        if (batch.done === true) complete = true;
      }
    }
    if (!complete || buffer.trim()) throw new Error("Incomplete restore response");
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

function renderRestoreProgress() {
  if (!ui?.restoreBar) return;
  const report = restoreReport;
  ui.restoreProgress.classList.toggle("rs-progress-idle", !report);
  if (!report) return;
  const count = report.files.length;
  const percent = report.phase === "searching" ? null : report.phase === "complete" ? 100 :
    report.phase === "finalizing" ? 99 : Math.min(99, Math.floor(count * 100 / report.count));
  setBar(ui.restoreBar, percent === null ? null : percent / 100);
  ui.restoreText.textContent = percent === null ? t("Searching folder…", "폴더 검색 중…") :
    `${count.toLocaleString()} / ${report.count.toLocaleString()} · ${percent}%`;
}

async function prepareRestorePage(session) {
  while (session.files.length) {
    const page = session.files.slice(0, PAGE);
    const previews = await canvasPreviews(page, true);
    if (previews.every(Boolean)) {
      session.previews.set(0, previews);
      return;
    }
    session.files.splice(0, page.length, ...page.filter((_, index) => previews[index]));
  }
}

async function runRestore(fromCanvas, input) {
  if (job || generation || restoring || choosingFolder || toolbarBusy) return;
  const count = checkedRestoreCount(input);
  const workflowGraph = graph();
  const workflow = workflowKey();
  const selection = fromCanvas ? canvasSelectionIds(workflowGraph) : null;
  const panelTarget = context?.graph === workflowGraph && context?.workflowKey === workflow ? context?.target : null;
  const params = { root: preferences.root, folder: preferences.folder, count,
    recursive: preferences.recursive ? "1" : "0" };
  const session = { files: [], previews: new Map(), page: 0, workflow, count, phase: "searching" };
  restoring = restoreReport = session;
  renderRestoreProgress();
  if (ui) renderControls();
  showStatus(t("Searching folder…", "폴더 검색 중…"));
  try {
    const output = fromCanvas ? await canvasTarget(false, selection) :
      panelTarget ? { workflowGraph, target: panelTarget, node: outputNode(workflowGraph, panelTarget.id) } : null;
    try {
      await readRestoreImages(params, images => {
        session.files.push(...images);
        session.phase = "registering";
        renderRestoreProgress();
      });
      if (output && workflowGraph === graph() && workflow === workflowKey()) await prepareRestorePage(session);
    } catch {
      throw new Error(t("Restore failed. Try again.", "복원에 실패했습니다. 다시 시도하세요."));
    }
    if (!session.files.length) throw new Error(missingRestoreImages());
    if (workflowGraph !== graph() || workflow !== workflowKey()) {
      throw new Error(t("The workflow changed.", "워크플로우가 변경되었습니다."));
    }
    if (session.files.length < count) {
      session.phase = "finalizing";
      renderRestoreProgress();
      await new Promise(resolve => setTimeout(resolve, 0));
    }
    if (output) {
      await displayCanvasPage(output, session, 0);
      outputSnapshot(workflowGraph, output.target.id).gallery = session;
    } else {
      if (workflowGraph !== graph() || workflow !== workflowKey()) {
        throw new Error(t("The workflow changed.", "워크플로우가 변경되었습니다."));
      }
      library = session.files;
      changeGallery("restored", 0);
    }
    session.phase = "complete";
    showStatus(t(`${session.files.length.toLocaleString()} images restored`, `${session.files.length.toLocaleString()}장 복원 완료`));
  } finally {
    restoring = null;
    if (session.phase !== "complete") restoreReport = null;
    renderRestoreProgress();
    if (ui) renderControls();
  }
}

async function moveCanvasPage(direction) {
  const output = await canvasTarget();
  const session = outputSnapshot(output.workflowGraph, output.target.id).gallery;
  if (!session) throw new Error(t("Use Restore on this output node first.", "이 결과 노드에서 먼저 이미지 복원을 실행하세요."));
  if (!await displayCanvasPage(output, session, session.page + direction)) return;
  const pages = Math.ceil(session.files.length / PAGE);
  showStatus(t(`Page ${session.page + 1} / ${pages} · ${session.files.length} restored images`,
    `${session.page + 1} / ${pages} 페이지 · 복원 이미지 ${session.files.length}장`));
}

async function finishOnCanvas(selectedNode) {
  const selectedFile = selectedNode && canvasImageFile(selectedNode);
  const output = await canvasTarget(true);
  if (selectedNode && (output.node !== selectedNode || selectedCanvasOutput() !== selectedNode ||
      fileKey(canvasImageFile(selectedNode)) !== fileKey(selectedFile))) {
    throw new Error(t("The selected output or image changed.", "선택한 결과 노드 또는 이미지가 변경되었습니다."));
  }
  const { source, original } = canvasImage(output);
  await finish({ ...output, source, original });
}

async function openCanvasOriginal() {
  const selection = canvasImage(await canvasTarget(), true);
  if (!selection) {
    const now = Date.now();
    if (now - originalHintTime >= 4500) {
      originalHintTime = now;
      showStatus(t("Select an image to view its original.", "원본을 볼 이미지를 먼저 선택하세요."));
    }
    return;
  }
  const { original } = selection;
  const caption = t("Original Image", "원본 이미지");
  const viewer = element("dialog", { className: "vf-original-view", "aria-label": caption });
  const image = element("img", { alt: caption, src: imageUrl(original) });
  viewer.append(element("header", {}, element("strong", { text: caption }),
    button(t("Close", "닫기"), () => viewer.close())), image);
  on(viewer, "close", () => viewer.remove(), { once: true });
  document.body.append(viewer);
  viewer.showModal();
}

function captureGenerated() {
  if (job || generation || restoring || toolbarBusy) return;
  const files = nativeFiles();
  if (!files.length) return;
  const seen = new Set(files.map(fileKey));
  library = [...files, ...library.filter(file => !seen.has(fileKey(file)))].slice(0, MAX_RESTORE_COUNT);
  changeGallery("restored", 0);
}

function queueCountControl() {
  const modern = document.querySelector?.(".batch-count input");
  const field = modern ?? document.getElementById?.("batchCountInputNumber");
  if (!field || field.disabled) return null;
  const configured = modern ? app.extensionManager?.setting?.get?.("Comfy.QueueButton.BatchCountLimit") :
    Number(document.getElementById?.("batchCountInputRange")?.max);
  const max = Number.isSafeInteger(configured) && configured > 0 ? configured : 100;
  const value = Number(field.value);
  if (!Number.isSafeInteger(value) || value < 1) return null;
  return { value, max, write(next) {
    field.value = String(next);
    field.dispatchEvent(new Event("input", { bubbles: true }));
    if (modern) field.dispatchEvent(new Event("blur"));
  } };
}

function batchSizeControl() {
  const id = context?.batchSizeId;
  if (!id || context.graph !== graph() || context.workflowKey !== workflowKey()) return null;
  const inputs = context.prompt[id].inputs;
  const node = outputNode(context.graph, id);
  const field = "batch_size";
  const widget = node?.widgets?.find(item => item.name === field);
  if ((node?.mode ?? 0) !== 0 || !Number.isSafeInteger(widget?.value) || widget.value < 1 ||
      (node.comfyClass ?? node.type) !== context.prompt[id].class_type ||
      node.inputs?.some(slot => slot.name === field && slot.link != null)) return null;
  return { node, widget, field, inputs, value: widget.value, min: Math.max(1, widget.options?.min ?? 1), max: widget.options?.max };
}

function updateBatchField(field, control, locked) {
  field.disabled = locked || !control;
  field.min = control?.min ?? 1;
  field.max = control?.max ?? "";
  if (field.disabled || document.activeElement !== field) field.value = control?.value ?? "";
}

function setBatchField(field, control, write) {
  if (!generation && !job && !restoring && control) {
    const next = Number(field.value);
    if (Number.isSafeInteger(next) && next >= (control.min ?? 1) && next <= (control.max ?? Infinity)) write(next);
  }
  renderGenerationControls();
}

function currentGenerationOutput() {
  if (!context?.target || context.graph !== graph() || context.workflowKey !== workflowKey()) return null;
  const id = context.target.id;
  const node = outputNode(context.graph, id);
  if (!node || (node.mode ?? 0) !== 0 || (node.comfyClass ?? node.type) !== context.prompt[id]?.class_type) return null;
  return { graph: context.graph, workflow: context.workflowKey, id, node };
}

function activeGenerationOutput(output) {
  return output?.workflow === workflowKey() && output.graph === graph() &&
    outputNode(output.graph, output.id) === output.node;
}

function generatedFiles() {
  return latestBatch && context?.target?.id === latestBatch.output.id && activeGenerationOutput(latestBatch.output) ? latestBatch.files : [];
}

function renderGenerationControls() {
  if (!ui?.generate) return;
  const count = queueCountControl();
  const size = batchSizeControl();
  const locked = Boolean(generation || job || restoring || choosingFolder);
  const nativeQueue = typeof app.queuePrompt === "function" && typeof api.queuePrompt === "function";
  updateBatchField(ui.batchCount, count, locked);
  updateBatchField(ui.batchSize, size, locked);
  ui.generate.textContent = generation ? generation.cancelling ? t("Stopping generation…", "생성 중지 중…") :
    t("■ Stop Generation", "■ 생성 중지") : generateLabel;
  ui.generate.dataset.stopping = String(Boolean(generation));
  ui.generate.disabled = generation ? generation.cancelling === true :
    locked || app.processingQueue === true || !count || count.value > count.max || !nativeQueue || !currentGenerationOutput();
  ui.generatedTab.disabled = Boolean(job) || (!generation && !generatedFiles().length && gallery !== "generated");
  ui.generationHint.textContent = !count || !nativeQueue ? t("The ComfyUI queue controls are unavailable.", "ComfyUI 실행 큐 설정을 사용할 수 없습니다.") :
    previewCapabilities && !previewCapabilities.generation_terminal ? t("Terminal tracking is unavailable. Update both Visual Finisher files and restart ComfyUI.",
      "터미널 연동을 사용할 수 없습니다. Visual Finisher를 덮어쓴 뒤 ComfyUI를 재시작하세요.") :
    !size && currentGenerationOutput() ? t("Set Batch Size in the workflow when there is no single editable batch-size node.",
      "배치 크기를 직접 조절할 노드가 하나로 정해지지 않으면 워크플로우에서 설정하세요.") : "";
}

function updateGenerationStatus(run) {
  if (!dialog?.open || !activeGenerationOutput(run.output)) return;
  if (generation === run) {
    showStatus(run.cancelling ? t("Stopping generation…", "생성 중지 중…") :
      t(`Generating · ${run.settled} / ${run.count} runs finished`, `생성 중 · ${run.settled} / ${run.count}회 종료`));
  } else if (run.withImages === run.count) {
    showStatus(t(`Generation complete · ${run.count} / ${run.count} runs`, `생성 완료 · ${run.count} / ${run.count}회`));
  } else if (run.stopRequested) {
    showStatus(t(`Generation stopped · ${run.withImages} / ${run.count} runs returned images`,
      `생성 중지 · ${run.count}회 중 ${run.withImages}회에서 이미지 확인`));
  } else {
    showStatus(t(`Generation ended · ${run.withImages} / ${run.count} runs returned images`,
      `생성 종료 · ${run.count}회 중 ${run.withImages}회에서 이미지 확인`), true);
  }
}

function wrapUpGeneration(run) {
  if (generation !== run) return;
  if (!run.submitting && !run.pending.size) generation = null;
  if (dialog?.open) {
    renderControls();
    renderGenerationProgress(run);
  }
  updateGenerationStatus(run);
}

function generatedReferences(images) {
  return Array.isArray(images) ? images.filter(file => file?.filename && ["output", "temp"].includes(file.type)) : [];
}

function finishGenerationBatch(run, batch, images, complete = false) {
  if (generation !== run || !run.pending.delete(batch.id)) return;
  run.settled++;
  if (complete) run.completed++;
  if (run.active === batch) run.active = null;
  const files = generatedReferences(images);
  if (files.length) {
    run.withImages++;
    if (batch.order > run.shown && activeGenerationOutput(run.output)) {
      run.shown = batch.order;
      latestBatch = { output: run.output, files };
      galleryIndices.generated = 0;
      if (dialog?.open && gallery === "generated" && context?.target?.id === run.output.id) selectIndex(0);
      else if (!dialog?.open && gallery === "generated") index = 0;
    }
  }
  wrapUpGeneration(run);
}

async function generationHistory(batch) {
  const history = await request(`/history/${encodeURIComponent(batch.id)}`);
  return history[batch.id];
}

async function finishFromHistory(run, batch) {
  if (batch.reading) return;
  batch.reading = true;
  try {
    // ComfyUI may send execution_success just before it writes the history entry.
    for (const wait of [0, 80, 240, 600]) {
      if (wait) await new Promise(resolve => setTimeout(resolve, wait));
      if (generation !== run || !run.pending.has(batch.id)) return;
      const entry = await generationHistory(batch).catch(() => null);
      if (entry) {
        const complete = entry.status?.status_str === "success";
        finishGenerationBatch(run, batch, complete ? entry.outputs?.[run.output.id]?.images : [], complete);
        return;
      }
    }
    finishGenerationBatch(run, batch, [], true);
  } finally {
    batch.reading = false;
  }
}

function generationEvent(type, detail) {
  const run = generation;
  if (!run || !detail?.prompt_id || (type === "executed" && String(detail.node) !== run.output.id)) return;
  const id = String(detail.prompt_id);
  const batch = run.pending.get(id);
  if (!batch) {
    // A very fast execution can report before the native queue response reaches us.
    if (run.early && (run.early.has(id) || run.early.size < 16)) {
      const events = run.early.get(id) ?? [];
      events.push([type, detail]);
      run.early.set(id, events);
    }
    return;
  }
  if (type === "executed") batch.images = generatedReferences(detail.output?.images);
  else if (type === "execution_success") {
    if (batch.images?.length) finishGenerationBatch(run, batch, batch.images, true);
    else void finishFromHistory(run, batch);
  } else if (type === "execution_error" || type === "execution_interrupted") finishGenerationBatch(run, batch, []);
  else if (batch.order >= run.progressOrder) {
    run.progressOrder = batch.order;
    run.active = batch;
    if (type === "progress_state") batch.progress.updateNodeStates(detail.nodes);
    else {
      if (type === "progress" && detail.node != null && batch.progress.current !== String(detail.node)) {
        batch.progress.update({ type: "executing", data: detail });
      }
      batch.progress.update({ type, data: detail });
    }
    if (dialog?.open) renderGenerationProgress(run);
  }
}

async function recoverGeneration() {
  const run = generation;
  if (!run || run.submitting || run.recovering) return;
  run.recovering = true;
  try {
    const { queue_running, queue_pending } = await request("/queue");
    if (!Array.isArray(queue_running) || !Array.isArray(queue_pending)) return;
    const queued = new Set([...queue_running, ...queue_pending].map(item => String(item[1])));
    // This also handles an item removed from the native queue before it starts.
    for (const batch of run.pending.values()) {
      if (generation !== run || queued.has(batch.id) || batch.reading) continue;
      const entry = await generationHistory(batch);
      const complete = entry?.status?.status_str === "success";
      finishGenerationBatch(run, batch, complete ? entry.outputs?.[run.output.id]?.images : [], complete);
    }
  } catch {
    // A socket reconnect or another native queue update will retry recovery.
  } finally {
    run.recovering = false;
  }
}

async function stopGeneration() {
  const run = generation;
  if (!run || run.cancelling) return;
  run.stopRequested = run.cancelling = true;
  renderGenerationControls();
  updateGenerationStatus(run);
  await run.submission?.catch(() => {});
  if (generation !== run) return;
  try {
    const jobIds = [...run.pending.keys()].reverse();
    if (jobIds.length) await request("/jobs/cancel", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ job_ids: jobIds }),
    });
    await recoverGeneration();
  } catch {
    run.cancelling = false;
    renderGenerationControls();
    throw new Error(t("ComfyUI could not stop this generation batch. Check the ComfyUI queue.",
      "생성 배치를 중지하지 못했습니다. ComfyUI 작업 목록을 확인하세요."));
  }
}

async function submitNativeGeneration(client, queue, args, terminal) {
  const [number, data, ...options] = args;
  if (!previewCapabilities?.generation_terminal || !data.workflow) return queue.apply(client, args);
  // ComfyUI carries this metadata to its prompt handler, which removes it before saving.
  const workflow = { ...data.workflow, extra: { ...data.workflow.extra,
    visual_finisher_generation: { id: terminal.id, count: terminal.count } } };
  terminal.sent = true;
  const response = await queue.call(client, number, { ...data, workflow }, ...options);
  if (response?.prompt_id) terminal.accepted.push(response.prompt_id);
  return response;
}

async function startGeneration() {
  if (generation || job || restoring || choosingFolder || toolbarBusy || app.processingQueue) return;
  const count = queueCountControl();
  const output = currentGenerationOutput();
  const queue = api.queuePrompt;
  if (!count || count.value > count.max || !output || typeof queue !== "function" || typeof app.queuePrompt !== "function") return;
  const run = { count: count.value, output, pending: new Map(), submitting: true, settled: 0, completed: 0,
    withImages: 0, shown: -1, progressOrder: -1, started: Date.now() };
  const terminal = { id: newJobToken(), count: run.count, sent: false, accepted: [] };
  generation = run;
  changeGallery("generated", 0);
  renderGenerationProgress(run);
  updateGenerationStatus(run);
  let nextOrder = 0;
  let requestId;
  let observe = false;
  const queueing = ({ detail }) => {
    if (requestId === undefined) requestId = detail?.requestId;
    else if (detail?.requestId !== requestId) observe = false;
  };
  const queued = ({ detail }) => { if (detail?.requestId === requestId) observe = false; };
  api.addEventListener("promptQueueing", queueing);
  api.addEventListener("promptQueued", queued);
  // The native queue owns serialization, widget callbacks and submission. Observe its
  // responses only for this invocation, to get the prompt IDs for the selected output.
  async function observeSubmission(...args) {
    if (!activeGenerationOutput(output) || args[1]?.output?.[output.id]?.class_type !== (output.node.comfyClass ?? output.node.type)) observe = false;
    if (!observe || nextOrder >= run.count) return queue.apply(this, args);
    observe = false;
    const order = nextOrder++;
    const stages = Object.entries(args[1].output).map(([id, node]) => ({ id, name: node._meta?.title || node.class_type, weighted: true }));
    const early = run.early = new Map();
    try {
      const response = await submitNativeGeneration(this, queue, args, terminal);
      const id = String(response?.prompt_id ?? "");
      if (id) {
        run.pending.set(id, { id, order, progress: new JobProgress(stages) });
        for (const [type, detail] of early.get(id) ?? []) generationEvent(type, detail);
      }
      return response;
    } catch (error) {
      observe = false;
      throw error;
    } finally {
      run.early = null;
    }
  }
  api.queuePrompt = observeSubmission;
  try {
    // Each call uses native queueing and its seed callbacks. A stop can prevent the next call.
    for (let index = 0; index < count.value && !run.stopRequested && activeGenerationOutput(output); index++) {
      if (app.processingQueue) break;
      requestId = undefined;
      observe = true;
      run.submission = app.queuePrompt(0, 1);
      if (await run.submission === false || nextOrder <= index) break;
    }
  } finally {
    observe = false;
    if (api.queuePrompt === observeSubmission) api.queuePrompt = queue;
    api.removeEventListener("promptQueueing", queueing);
    api.removeEventListener("promptQueued", queued);
    run.submitting = false;
    if (terminal.sent) {
      void request(ROUTE + "/generation-submitted", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: terminal.id, accepted: terminal.accepted }),
      }).then(({ registered }) => {
        if (registered < terminal.accepted.length && previewCapabilities) {
          previewCapabilities.generation_terminal = false;
          if (dialog?.open) renderGenerationControls();
        }
      }).catch(() => {});
    }
    wrapUpGeneration(run);
    void recoverGeneration();
  }
}

function folderCaption(kind) {
  const setting = kind === "source" ? preferences.root : preferences.resultsFolder;
  const path = kind === "source" ? preferences.sourcePath : preferences.resultsPath;
  if (path) return path;
  if (kind === "source") {
    const root = setting === "output" ? "ComfyUI / output" : configuredSources.get(setting) ?? setting;
    return preferences.folder ? `${root}/${preferences.folder}` : root;
  }
  return `output/${setting}`;
}

async function selectFolder(kind) {
  if (job || restoring || choosingFolder) return;
  choosingFolder = true;
  renderControls();
  showStatus(t("Choose a folder in the system dialog…", "시스템 창에서 폴더를 선택하세요…"));
  try {
    const previous = kind === "source" ? preferences.root : preferences.resultsFolder;
    const response = await request(ROUTE + "/choose-folder", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind, previous }),
    });
    if (response.cancelled) {
      showStatus(t("Folder selection canceled.", "폴더 선택을 취소했습니다."));
      return;
    }
    if (kind === "source") Object.assign(preferences, { root: response.folder, folder: "", sourcePath: response.path });
    else Object.assign(preferences, { resultsFolder: response.folder, resultsPath: response.path });
    storePreferences();
    showStatus(t("Folder selected.", "폴더를 선택했습니다."));
  } finally {
    choosingFolder = false;
    renderControls();
  }
}

async function loadConfiguredSources() {
  const { roots } = await request(ROUTE + "/roots");
  for (const root of roots) {
    if (root.id !== "output") configuredSources.set(root.id, root.name);
  }
  ui.configuredSources.replaceChildren(element("option", { value: "", text: t("Configured folders", "등록된 폴더") }),
    ...[...configuredSources].map(([value, text]) => element("option", { value, text })));
  ui.configuredSources.hidden = configuredSources.size === 0;
}

function useDefaultSource() {
  if (job || restoring || choosingFolder) return;
  Object.assign(preferences, { root: "output", folder: "", sourcePath: "" });
  storePreferences();
  renderControls();
}

function graphSwitch({ id, field }) {
  const current = graph();
  if (!context || context.graph !== current) return null;
  const inputs = context.prompt[id]?.inputs;
  const node = outputNode(current, id);
  if (typeof inputs?.[field] !== "boolean" || !node || (node.mode ?? 0) !== 0 ||
      (node.comfyClass ?? node.type) !== context.prompt[id].class_type) return null;
  const stage = node.widgets?.find(widget => widget.name === "stage");
  if (field === "enabled" && stage?.value !== inputs.stage) return null;
  const widget = node.widgets?.find(widget => widget.name === field);
  if (typeof widget?.value !== "boolean" || node.inputs?.some(slot => slot.name === field && slot.link != null)) return null;
  return { node, widget, id, field, inputs };
}

function writeGraphWidgets(changes) {
  const modified = changes.filter(({ widget, value }) => widget.value !== value);
  if (!modified.length) return;
  const current = graph();
  current.beforeChange?.();
  try {
    for (const { node, widget, field, inputs, value } of modified) {
      const previous = widget.value;
      widget.value = value;
      widget.callback?.(value, app.canvas, node, app.canvas?.graph_mouse);
      inputs[field] = widget.value;
      node.onWidgetChanged?.(field, widget.value, previous, widget);
      node.graph?.incrementVersion?.();
      node.setDirtyCanvas?.(true, true);
    }
  } finally {
    current.afterChange?.();
  }
}

function baseFreeUControl() {
  const id = context?.baseFreeUId;
  return id ? graphSwitch({ id, field: "enabled" }) : null;
}

function updateBaseFreeU() {
  if (generation || job) return;
  const control = baseFreeUControl();
  if (control) writeGraphWidgets([{ ...control, value: ui.baseFreeU.checked }]);
  renderControls();
}

function canvasFeatureStates() {
  try {
    return featureStates(context?.prompt, context?.target, objectInfo);
  } catch {
    return featureStates(null, null, objectInfo);
  }
}

function postProcessingSwitches(states) {
  return states.flatMap(state => state.switches.map(graphSwitch).filter(Boolean));
}

function featureRows(states) {
  return states.flatMap(feature => {
    const { key, multiple, switches, direct } = feature;
    const name = key === "freeu" ? t("FreeU V2 · Post-Processing", "FreeU V2 · 후처리") : FEATURES[key].label;
    const rows = (multiple || direct) && switches.length
      ? switches.map(toggle => ({
        ...toggle, key, toggle,
        name: switches.some(other => other !== toggle && other.name === toggle.name)
          ? `${toggle.name} (#${toggle.id})` : toggle.name,
      })) : [{ ...feature, ...direct, name, toggle: switches[0] }];
    if (direct && switches.length) rows.push({
      key, ...direct, name: t("Dynamic Prompts · Direct connection", "Dynamic Prompts · 직접 연결"),
    });
    return rows;
  });
}

function renderControls() {
  if (!ui) return;
  renderGenerationControls();
  const baseFreeU = baseFreeUControl();
  const processingLocked = Boolean(job || generation);
  ui.baseGeneration.hidden = !baseFreeU;
  ui.baseFreeU.checked = baseFreeU?.widget.value === true;
  ui.baseFreeU.disabled = processingLocked;
  const states = canvasFeatureStates();
  const rows = featureRows(states);
  const editable = rows.map(({ toggle }) => Boolean(toggle && graphSwitch(toggle)));
  const signature = JSON.stringify([context?.target?.id, rows, editable, processingLocked]);
  if (ui.features.dataset.signature !== signature) {
    ui.features.dataset.signature = signature;
    const renderedGraph = context?.graph;
    const renderedTarget = context?.target?.id;
    ui.features.replaceChildren(...rows.map(({ key, name, state, missingModel, missingNodes, enabled, toggle, inUse }, index) => {
      const spec = FEATURES[key];
      const checkbox = element("input", {
        type: "checkbox", checked: enabled,
        disabled: processingLocked || !editable[index] || (state !== "ready" && !enabled),
      });
      on(checkbox, "change", () => {
        if (!toggle || job || generation || context?.graph !== renderedGraph || context?.target?.id !== renderedTarget) return;
        const updated = canvasFeatureStates().find(feature => feature.key === key)?.switches.find(branch => branch.id === toggle.id);
        const control = updated && graphSwitch(updated);
        if (control && (!checkbox.checked || updated.state === "ready")) {
          writeGraphWidgets([{ ...control, value: checkbox.checked }]);
        }
        checkbox.checked = control?.widget.value === true;
        renderControls();
      });
      const row = element("div", { className: "rs-feature" }, label(name, checkbox));
      if (state === "install") {
        const providers = Object.values(FEATURES).filter(item => item.install &&
          (item === spec || item.nodes.some(type => missingNodes?.includes(type))));
        const links = [...new Map(providers.flatMap(item => item.install))].map(([name, url]) => element("a", {
          text: name, href: url, target: "_blank", rel: "noopener noreferrer",
        }));
        const reason = missingNodes?.length
          ? t(`Required node unavailable: ${missingNodes.join(", ")}`, `필요한 노드: ${missingNodes.join(", ")}`)
          : t("Extension required", "확장기능 설치 필요");
        row.append(element("small", { text: reason }), ...links);
      } else if (state === "model") {
        row.append(element("small", { text: t(`Choose a model in ${missingModel.node}`, `${missingModel.node}에서 모델 선택`),
          title: missingModel.value }));
      } else if (state === "inactive") {
        row.append(element("small", { text: t("Not in use", "현재 미사용") }));
      } else if (state === "connect") {
        row.append(element("small", { text: t("Not connected", "미연결") }));
      } else {
        const usage = inUse ? t("In use", "사용 중") : t("Not in use", "현재 미사용");
        row.append(element("small", { text: editable[index] ? usage :
          `${usage} · ${t("Controlled by the graph", "노드에서 제어")}` }));
      }
      const previous = (preferences.previousOverrides ?? preferences.overrides)?.[key];
      const feature = states.find(entry => entry.key === key);
      if (editable[index] && !feature?.multiple && typeof previous === "boolean" && previous !== enabled &&
          (!previous || state === "ready")) {
        const caption = previous ? t("Apply previous setting · On", "이전 설정 적용 · 켜짐") :
          t("Apply previous setting · Off", "이전 설정 적용 · 꺼짐");
        row.append(button(caption, () => {
          if (job || generation || workflowKey() !== context?.workflowKey || context?.graph !== renderedGraph ||
              context?.target?.id !== renderedTarget) return;
          const control = graphSwitch(toggle);
          if (control) writeGraphWidgets([{ ...control, value: previous }]);
          renderControls();
        }, { disabled: processingLocked }));
      }
      return row;
    }));
  }
  ui.finish.disabled = !displayedFile() || !context?.target?.boundary || Boolean(job || restoring || generation) || choosingFolder ||
    !states.some(({ key, enabled, state }) => enabled && state === "ready" && !["freeu", "dynamic"].includes(key));
  ui.restore.disabled = Boolean(restoring || job || generation || choosingFolder);
  ui.capture.disabled = Boolean(restoring || job || generation) || !nativeFiles().length;
  ui.sourceFolder.textContent = folderCaption("source");
  ui.sourceFolder.title = ui.sourceFolder.textContent;
  ui.sourceFolder.disabled = Boolean(job) || restoring || choosingFolder;
  ui.useDefaultSource.disabled = ui.sourceFolder.disabled || (preferences.root === "output" && !preferences.folder);
  ui.configuredSources.disabled = ui.sourceFolder.disabled;
  ui.configuredSources.value = configuredSources.has(preferences.root) ? preferences.root : "";
  ui.target.disabled = Boolean(job || generation) || !context?.target;
  const offSwitches = outputSnapshot(context?.graph, context?.target?.id)?.offSwitches;
  ui.allOff.disabled = processingLocked || (!offSwitches && !postProcessingSwitches(states).some(({ widget }) => widget.value));
  ui.allOff.textContent = offSwitches ? t("Restore Selection", "이전 선택 복원") :
    t("Turn Off Graph Switches", "후처리 스위치 끄기");
  ui.panelMessage.textContent = context?.target?.boundary ? "" : t("Connect a Visual Finisher Base Image to the output to run post-processing.",
    "결과 노드에 Visual Finisher 기본 이미지를 연결하면 후처리를 실행할 수 있습니다.");
  const detail = states.find(state => state.key === "detailer");
  detailEnabled = job?.plan.stages.some(stage => stage.group === "detailer") ||
    (detail?.enabled && detail.state === "ready");
  updatePreviewControls();
  renderDetailWindow();
  renderResultStorage();
  renderPreviewSettings(states);
}

function renderResultStorage() {
  const archive = Boolean(preferences.resultsFolder);
  const path = archive ? folderCaption("results") : "ComfyUI / temp";
  if (ui.storageLocation.textContent !== path) {
    ui.storageLocation.textContent = path;
    ui.storageLocation.title = path;
  }
  ui.chooseResultsFolder.setAttribute("aria-pressed", String(archive));
  ui.useTemp.setAttribute("aria-pressed", String(!archive));
  for (const control of [ui.chooseResultsFolder, ui.useTemp]) {
    control.disabled = Boolean(job) || choosingFolder || restoring;
  }
  if (ui.resumeHistory) ui.resumeHistory.disabled = Boolean(job);
}

function useComfyTemp() {
  if (job || choosingFolder || restoring || !preferences.resultsFolder) return;
  Object.assign(preferences, { resultsFolder: "", resultsPath: "" });
  storePreferences();
  renderControls();
}

function renderPreviewSettings(states) {
  let entries = job?.plan.stages ?? [];
  if (!job && context?.target?.boundary) {
    const enabled = states.some(state => state.state === "ready" && state.enabled);
    if (enabled) {
      try {
        entries = makePlan(context.prompt, context.target.id, { filename: "preview.png", type: "output" },
          "preview-settings").stages;
      } catch {
        entries = states.filter(state => state.state === "ready" && state.enabled)
          .map(state => ({ id: state.key, group: state.key, name: FEATURES[state.key].label }));
      }
    }
  }
  entries = entries.filter(stage => ["hires", "refiner", "detailer", "ultimate"].includes(stage.group));
  ui.previewSettings.hidden = entries.length < 2;
  if (ui.previewSettings.hidden) ui.previewSettings.open = false;
  const signature = JSON.stringify(entries);
  if (ui.previewOptions.dataset.signature === signature) return;
  ui.previewOptions.dataset.signature = signature;
  ui.previewOptions.replaceChildren(...entries.map(stage => {
    const selectKey = previewKey(stage);
    const checkbox = element("input", { type: "checkbox", checked: previewEnabled(stage) });
    on(checkbox, "change", () => {
      preferences.previewStages[selectKey] = checkbox.checked;
      storePreferences();
      if (job?.progress.stage && !previewEnabled(job.progress.stage)) clearPreview();
    });
    return label(stage.name, checkbox);
  }));
}

function previewKey(stage) {
  if (stage.id === stage.group) return stage.group;
  return `${stage.group}/${stage.id}/${stage.name}`;
}

function previewEnabled(stage) {
  return Boolean(stage && (preferences.previewStages[previewKey(stage)] ?? preferences.previewStages[stage.group] ?? true));
}

function setBar(bar, value) {
  if (value === null) bar.removeAttribute("value");
  else bar.value = value;
}

function renderGenerationProgress(run) {
  if (!activeGenerationOutput(run.output)) return renderProgress(null, false, null);
  const stage = run.active?.progress;
  const live = generation === run;
  const overall = (run.completed + (stage?.overall ?? 0)) / run.count;
  renderProgress({ overall: Math.min(0.99, overall), fraction: live ? stage?.fraction ?? null : 0,
    stage: stage?.stage, steps: stage?.steps }, !live && run.completed === run.count, run);
}

function renderProgress(progress, complete = false, activity = job) {
  const overall = complete ? 1 : progress?.overall ?? (activity ? null : 0);
  const current = complete ? 1 : progress ? progress.fraction : activity ? null : 0;
  setBar(ui.overall, overall);
  setBar(ui.current, current);
  ui.overallText.textContent = overall === null ? "—" : (complete ? "100%" : activity ? `≈${Math.round(overall * 100)}%` : "");
  const percent = current === null ? "—" : `${Math.round(current * 100)}%`;
  ui.currentText.textContent = (activity || complete) ? progress?.steps ? `${progress.steps} · ${percent}` : percent : "";
  ui.stageText.textContent = progress?.stage?.name || t("Current stage", "현재 단계");
  renderStopButton();
  if (activity) {
    const elapsed = Math.floor((Date.now() - activity.started) / 1000);
    ui.elapsed.textContent = `${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, "0")}`;
  }
}

function renderStopButton() {
  if (!ui?.stop) return;
  ui.stop.hidden = !(job?.accepted && !job.terminal && stopSupport === true);
  ui.stop.disabled = Boolean(job?.stopPending);
}

async function detectJobStop(active) {
  if (stopSupport !== undefined) return;
  try {
    const response = await api.fetchApi(`/jobs/${encodeURIComponent(active.id)}/cancel`, { method: "HEAD" });
    if (job !== active || serverSession !== active.session) return;
    const methods = response.headers.get("allow")?.split(",").map(value => value.trim());
    if (!response.ok && response.status !== 404 && response.status !== 405) return;
    stopSupport = methods?.includes("POST") === true;
    renderStopButton();
  } catch { /* Native job control remains available from ComfyUI. */ }
}

async function stopPostProcessing() {
  const active = job;
  if (!active?.accepted || active.terminal || active.stopPending || stopSupport !== true) return;
  active.stopPending = true;
  renderStopButton();
  showStatus(t("Stopping post-processing…", "중지 요청 중…"));
  try {
    const response = await api.fetchApi(`/jobs/${encodeURIComponent(active.id)}/cancel`, { method: "POST" });
    if (job !== active || active.terminal) return;
    if (response.status === 404 || response.status === 405) stopSupport = false;
    if (!response.ok) throw new Error(t("ComfyUI could not stop this job. Check its queue.",
      "ComfyUI에서 이 작업을 중지하지 못했습니다. 작업 목록을 확인하세요."));
    const result = await response.json();
    active.stopDispatched = result.cancelled === true;
    active.stopPending = active.stopDispatched;
    if (!active.stopDispatched && job === active && !active.terminal) {
      showStatus(t("Checking the job status in ComfyUI…", "ComfyUI의 작업 상태를 확인 중…"));
    }
  } finally {
    active.stopPending = Boolean(active.stopDispatched);
    renderStopButton();
  }
}

async function nativeJobStopped(active) {
  if (stopSupport !== true) return false;
  let response;
  try { response = await api.fetchApi(`/jobs/${encodeURIComponent(active.id)}`); }
  catch { return false; }
  if (response.ok) {
    active.missingJob = 0;
    active.seenJob = true;
    return (await response.json().catch(() => ({}))).status === "cancelled";
  }
  if (response.status !== 404 || ++active.missingJob < 2) return false;
  const history = await request("/history/" + encodeURIComponent(active.id));
  if (history?.[active.id]) return false;
  if (active.stopDispatched || active.seenJob) return true;
  throw new Error(t("ComfyUI could no longer find this job. Check its queue.",
    "ComfyUI에서 이 작업을 찾을 수 없습니다. 작업 목록을 확인하세요."));
}

function acceptEvent(active, message) {
  if (job !== active) return;
  const { data, type } = message;
  if (type === "preview") {
    const stage = active.progress.stage;
    if (!active.acceptPreview || !preferences.live || !stage || (!ui.previewSettings.hidden && !previewEnabled(stage)) || !dialog.open) return;
    if (message.metadata?.prompt_id && message.metadata.prompt_id !== active.id) return;
    if (message.metadata?.node_id != null && String(message.metadata.node_id) !== stage.id) return;
    void decodePreview(data, stage.group === "detailer");
    return;
  }
  if (!data || (active.id && data.prompt_id && data.prompt_id !== active.id)) return;
  if (!active.id && data.prompt_id) active.id = data.prompt_id;
  if (type === "executing") {
    active.acceptPreview = data.node != null;
    clearPreview();
  }
  if (type === "execution_error" || type === "execution_interrupted") {
    active.acceptPreview = false;
    clearPreview();
  }
  active.progress.update(message);
  if (["progress", "executing", "execution_cached"].includes(type)) renderProgress(active.progress);
}

function newJobToken() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, value => value.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

async function finish(canvasSelection) {
  if (job || generation || restoring || choosingFolder || (!canvasSelection && toolbarBusy)) return;
  const source = canvasSelection?.source ?? displayedFile();
  const selectedId = canvasSelection?.target.id ?? context?.target?.id;
  if (!source || !selectedId) return;
  const selectedGraph = canvasSelection?.workflowGraph ?? graph();
  const selectedWorkflow = workflowKey();
  const selectedNode = canvasSelection?.node ?? outputNode(selectedGraph, selectedId);
  if (!dialog) makeInterface();
  const jobToken = newJobToken();
  // Set the job before queueing so two clicks cannot submit the same selection.
  const active = { source, resultsFolder: preferences.resultsFolder, resultsPath: folderCaption("results"), id: null, started: Date.now(),
    acceptPreview: false, missingJob: 0, plan: { stages: [] }, progress: new JobProgress([]) };
  if (inspect) toggleInspect(false);
  job = active;
  ui.elapsed.textContent = "0:00";
  renderGallery();
  renderProgress(active.progress);
  showStatus(t("Preparing post-processing…", "후처리 준비 중…"));
  let monitor;
  let timer;
  let completed = false;
  let stopped = false;
  let previewError;
  let historyStored = true;
  try {
    await refreshServerSession();
    const session = active.session = serverSession;
    const { output, workflow } = canvasSelection?.snapshot ?? await app.graphToPrompt(selectedGraph);
    if (selectedGraph !== graph() || selectedWorkflow !== workflowKey() ||
        (!canvasSelection && fileKey(source) !== fileKey(displayedFile()))) {
      throw new Error(t("The workflow or image changed.", "워크플로우 또는 이미지가 변경되었습니다."));
    }
    objectInfo = await request("/object_info");
    active.plan = makePlan(output, selectedId, source, jobToken, objectInfo);
    if (active.resultsFolder) active.plan.prompt[active.plan.result].inputs.results_folder = active.resultsFolder;
    if (Object.values(active.plan.prompt).some(node => node.class_type === "DPRandomGenerator")) {
      const info = await request(ROUTE + "/metadata?" + new URLSearchParams(source));
      reuseDynamicMetadata(active.plan, info.metadata);
    }
    active.progress = new JobProgress(active.plan.stages);
    const socketUrl = new URL(api.apiURL("/ws?" + new URLSearchParams({ clientId: jobToken })), location.href);
    socketUrl.protocol = socketUrl.protocol === "https:" ? "wss:" : "ws:";
    monitor = openMonitor(socketUrl, message => acceptEvent(active, message));
    const monitoring = await monitor.ready;
    if (!monitoring) monitor.close();
    if (selectedGraph !== graph() || selectedWorkflow !== workflowKey() || outputNode(selectedGraph, selectedId) !== selectedNode) {
      throw new Error(t("The workflow changed.", "워크플로우가 변경되었습니다."));
    }
    const submitted = await request("/prompt", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt: active.plan.prompt, client_id: jobToken, prompt_id: jobToken,
        extra_data: {
          preview_method: preferences.live && !canvasSelection ? "taesd" : "none",
          extra_pnginfo: { source, workflow, version: VERSION },
        },
      }),
    });
    if (!submitted.prompt_id) throw new Error(t("ComfyUI did not return a job ID.", "ComfyUI가 실행 ID를 반환하지 않았습니다."));
    active.id = submitted.prompt_id;
    active.accepted = true;
    void detectJobStop(active);
    renderControls();
    renderProgress(active.progress);
    showStatus(monitoring ? t("Post-processing queued", "후처리 접수") :
      t("Queued · live connection unavailable", "후처리 접수 · 실시간 연결 불가"));
    timer = setInterval(() => renderProgress(active.progress), 1000);
    const history = await trackHistory(request, active.id, undefined, () => nativeJobStopped(active));
    active.terminal = true;
    renderStopButton();
    const failure = (history?.status?.messages || []).find(([kind]) => ["execution_error", "execution_interrupted"].includes(kind));
    if (!history || failure?.[0] === "execution_interrupted") {
      stopped = true;
      return;
    }
    const files = history.outputs?.[active.plan.result]?.images;
    if (history.status?.status_str === "error" || !files?.length) {
      throw new Error(failure?.[1]?.exception_message || t("Post-processing did not return an image.", "후처리 결과 이미지가 없습니다."));
    }
    if (session !== serverSession) throw new Error(t("ComfyUI restarted before the result could be opened.",
      "결과를 열기 전에 ComfyUI가 재시작되었습니다."));
    const chain = rememberResults(canvasSelection?.original ?? source, files);
    historyStored = storeHistory(chain.source, files);
    if (selectedGraph === graph() && selectedWorkflow === workflowKey()) {
      useHistory(chain);
      resetZoom();
      try {
        const previews = await canvasPreviews(files);
        if (session === serverSession && selectedWorkflow === workflowKey() && outputNode(selectedGraph, selectedId) === selectedNode) {
          syncNative(previews, selectedId, selectedGraph, files, chain.source);
        }
      } catch (error) {
        previewError = error;
      }
    }
    completed = true;
    ui.elapsed.dateTime = `PT${Math.floor((Date.now() - active.started) / 1000)}S`;
  } finally {
    clearInterval(timer);
    monitor?.close();
    job = null;
    clearPreview();
    renderProgress(null, completed);
    renderGallery();
    if (stopped) showStatus(t("Post-processing stopped.", "후처리 중지됨"));
    else if (previewError) showStatus(t(
      `Result ready in Visual Finisher · could not update the output node: ${previewError.message}`,
      `Visual Finisher에 결과가 있습니다 · 결과 노드 표시 실패: ${previewError.message}`), true);
    else if (completed && !historyStored) showStatus(t(
      "Post-processing complete · could not save the history for the next launch.",
      "후처리 완료 · 다음 실행을 위한 이력을 저장하지 못했습니다."), true);
    else if (completed) showStatus(active.resultsFolder ?
      t(`Post-processing complete · saved to ${active.resultsPath}`, `후처리 완료 · ${active.resultsPath}에 보관됨`) :
      t("Post-processing complete · temporary result", "후처리 완료 · 임시 결과"));
  }
}

function toggleInspect(next = !inspect) {
  const file = displayedFile();
  if (inspect === next || (next && (!file || job))) return;
  clearTimeout(inspectClickTimer);
  hideImageHint();
  drag = null;
  const key = fileKey(file);
  if (next) panelViewport = { key, zoom, pan };
  inspect = next;
  ui.workspace.classList.toggle("rs-inspect", inspect);
  ui.inspect.textContent = inspect ? t("Back to ComfyUI Canvas", "ComfyUI 캔버스로 돌아가기") : `⛶ ${expandLabel}`;
  ui.inspect.setAttribute("aria-label", inspect ? ui.inspect.textContent : expandLabel);
  ui.inspect.classList.toggle("rs-accent", !inspect);
  ui.zoomHint.hidden = !inspect;
  (inspect ? ui.imageTools : ui.galleryNavigation).prepend(ui.navigation);
  ui.close.title = inspect ? t("Back to Visual Finisher", "Visual Finisher로 돌아가기") : t("Close Visual Finisher", "Visual Finisher 닫기");
  ui.close.setAttribute("aria-label", ui.close.title);
  if (!inspect && panelViewport?.key === key) {
    ({ zoom, pan } = panelViewport);
    applyZoom();
  } else resetZoom();
  if (!inspect) panelViewport = undefined;
  renderDetailWindow();
}

function fitToPixels() {
  clearTimeout(inspectClickTimer);
  if (!inspect || !ui.image.naturalWidth || !ui.image.clientWidth) return;
  zoom = ui.image.naturalWidth / ui.image.clientWidth;
  pan = [0, 0];
  applyZoom();
}

function togglePixelFit() {
  if (Math.abs(zoom - 1) > 0.01 || pan.some(Boolean)) resetZoom();
  else fitToPixels();
}

function stepInspectionZoom(direction) {
  if (!inspect || !displayedFile() || !ui.image.naturalWidth) return;
  clearTimeout(inspectClickTimer);
  const maxZoom = Math.max(30, ui.image.naturalWidth / Math.max(1, ui.image.clientWidth));
  const next = clamp(zoom * Math.pow(1.2, direction), 0.15, maxZoom);
  pan = pan.map(offset => offset * next / zoom);
  zoom = next;
  applyZoom();
}

async function imageResponse(file) {
  const response = await fetch(imageUrl(file), { credentials: "same-origin" });
  if (!response.ok) throw new Error(t("Could not read the full image.", "전체 해상도 이미지를 읽을 수 없습니다."));
  return response;
}

async function saveImage() {
  const file = displayedFile();
  if (!file || job) return;
  if (window.showSaveFilePicker) {
    try {
      const handle = await window.showSaveFilePicker({ id: "restore-studio", suggestedName: file.filename });
      const response = await imageResponse(file);
      const target = await handle.createWritable();
      await response.body.pipeTo(target);
      showStatus(t("Image saved", "이미지 저장 완료"));
      return;
    } catch (error) {
      if (error.name === "AbortError") return;
      if (error.name !== "SecurityError") throw error;
    }
  }
  const url = URL.createObjectURL(await (await imageResponse(file)).blob());
  const link = element("a", { href: url, download: file.filename });
  dialog.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  showStatus(t("Image sent to browser downloads", "브라우저 다운로드로 보냈습니다"));
}

async function copyImage() {
  const file = displayedFile();
  if (!file || job) return;
  if (!navigator.clipboard?.write || !window.ClipboardItem) throw new Error(t("Clipboard is unavailable.", "클립보드를 사용할 수 없습니다."));
  const png = imageResponse(file).then(async response => {
    const blob = await response.blob();
    if (blob.type === "image/png") return blob;
    const bitmap = await createImageBitmap(blob);
    try {
      const canvas = element("canvas", { width: bitmap.width, height: bitmap.height });
      canvas.getContext("2d").drawImage(bitmap, 0, 0);
      return await new Promise((resolve, reject) => canvas.toBlob(result => result ? resolve(result) : reject(new Error("Could not copy image."))));
    } finally { bitmap.close(); }
  });
  await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]);
  showStatus(t("Image copied", "이미지 복사 완료"));
}

async function showMetadata() {
  const file = displayedFile();
  if (!file) return;
  const info = await request(ROUTE + "/metadata?" + new URLSearchParams(file));
  const summary = `${file.filename}\n${info.width} × ${info.height} · ${info.format}\n\n`;
  ui.infoText.textContent = summary + Object.entries(info.metadata).map(([key, value]) => `${key}\n${value}`).join("\n\n");
  if (!ui.info.open) ui.info.showModal();
}

function closeContextMenu() {
  ui.menu.hidden = true;
}

function showContextMenu(event) {
  if (!displayedFile() || job) return;
  event.preventDefault();
  ui.menu.hidden = false;
  const { width, height } = ui.menu.getBoundingClientRect();
  ui.menu.style.left = Math.max(8, Math.min(event.clientX, window.innerWidth - width - 8)) + "px";
  ui.menu.style.top = Math.max(8, Math.min(event.clientY, window.innerHeight - height - 8)) + "px";
  ui.menu.querySelector("button")?.focus();
}

function toggleAll() {
  if (job || generation || !context || context.graph !== graph()) return;
  const snapshot = outputSnapshot(context.graph, context.target?.id);
  if (!snapshot) return;
  const switches = postProcessingSwitches(canvasFeatureStates());
  if (snapshot.offSwitches) {
    const restore = switches.filter(({ widget }) => snapshot.offSwitches.has(widget));
    writeGraphWidgets(restore.map(control => ({ ...control, value: true })));
    delete snapshot.offSwitches;
  } else {
    const enabled = switches.filter(({ widget }) => widget.value);
    if (!enabled.length) return;
    writeGraphWidgets(enabled.map(control => ({ ...control, value: false })));
    snapshot.offSwitches = new Set(enabled.map(({ widget }) => widget));
  }
  renderControls();
}

function closeStudio() {
  hideImageHint();
  if (inspect) toggleInspect(false);
  if (ui.info.open) ui.info.close();
  if (ui.historyConfirm?.open) ui.historyConfirm.close();
  clearInterval(workflowTimer);
  closeContextMenu();
  clearPreview();
  if (dialog.open) dialog.close();
}

function makeInterface() {
  dialog = element("dialog", { className: "restore-studio", "aria-labelledby": "rs-title" });
  document.body.append(dialog);
  ui = {};

  ui.target = element("select", { hidden: true, "aria-label": t("Output Node", "결과 노드") });
  on(ui.target, "change", () => {
    if (generation || job) return;
    const workflow = workflowKey();
    const node = outputNode(graph(), ui.target.value);
    const canvas = app.canvas;
    if (node && canvas && (!canvas.graph || canvas.graph === graph())) {
      if (typeof canvas.selectItems === "function") canvas.selectItems([node]);
      else canvas.selectNode?.(node);
    }
    if (workflow) preferredOutputs.set(workflow, ui.target.value);
    refreshWorkflow();
  });
  ui.restoreTab = button(t("Image Gallery", "이미지 갤러리"), () => {
    if (gallery !== "restored") changeGallery("restored");
  });
  ui.generatedTab = button(t("Latest Batch", "최신 생성 배치"), () => {
    if (gallery !== "generated") changeGallery("generated");
  });
  ui.resultTab = button(t("Result Images", "결과 이미지"), () => {
    if (gallery === "results" || job) return;
    const chain = historyFor(displayedFile() ?? resultSource);
    if (!chain) return;
    if (chain.results !== results) useHistory(chain);
    changeGallery("results");
  });
  ui.capture = button(t("Load Generated Images", "생성 이미지 불러오기"), captureGenerated, {
    title: t("Load the images shown in the selected ComfyUI output node.",
      "선택한 ComfyUI 결과 노드에 표시된 이미지를 불러옵니다."),
  });
  ui.batchCount = element("input", { type: "number", min: 1, step: 1 });
  ui.batchSize = element("input", { type: "number", min: 1, step: 1 });
  on(ui.batchCount, "change", () => {
    const control = queueCountControl();
    setBatchField(ui.batchCount, control, value => control.write(value));
  });
  on(ui.batchSize, "change", () => {
    const control = batchSizeControl();
    setBatchField(ui.batchSize, control, value => writeGraphWidgets([{ ...control, value }]));
  });
  ui.generate = button(generateLabel, watch(() => generation ? stopGeneration() : startGeneration()),
    { className: "rs-primary rs-accent", disabled: true });
  ui.generationHint = element("p", { className: "rs-panel-message" });
  const generationPanel = element("section", { className: "rs-generation" },
    element("div", { className: "rs-batch-fields" },
      label(t("Batch Count", "배치 횟수"), ui.batchCount), label(t("Batch Size", "배치 크기"), ui.batchSize)),
    ui.generationHint, ui.target);
  ui.status = element("output", { className: "rs-status", role: "status", "aria-live": "polite" });
  ui.close = button("×", () => inspect ? toggleInspect(false) : closeStudio(), {
    className: "rs-primary rs-close", title: t("Close Visual Finisher", "Visual Finisher 닫기"),
    "aria-label": t("Close Visual Finisher", "Visual Finisher 닫기"),
  });
  ui.zoomHint = element("span", { className: "rs-zoom-hint", hidden: true,
    text: t("↑ Zoom in · ↓ Zoom out", "↑ 확대 · ↓ 축소") });
  const credits = element("div", { className: "rs-credits" },
    element("span", { "aria-hidden": "true", text: "·" }),
    element("span", {}, "by ", element("a", {
      href: "https://www.reddit.com/user/FOR_000/", target: "_blank", rel: "noopener noreferrer", text: "FOR_000",
    })),
    element("span", { "aria-hidden": "true", text: "·" }),
    element("a", {
      href: "https://github.com/flynbird-cyber", target: "_blank", rel: "noopener noreferrer", text: "GitHub flynbird-cyber ↗",
    }));
  const brand = element("div", { className: "rs-brand" },
    element("div", { className: "rs-brand-line" },
      element("h1", { id: "rs-title" }, "Visual Finisher",
        element("span", { className: "rs-version", text: `v${VERSION}` })), credits), ui.zoomHint);
  ui.header = element("header", { className: "rs-header" }, ui.status, brand, ui.close);

  ui.image = element("img", { alt: t("Selected image", "선택 이미지"), draggable: false, hidden: true, decoding: "async" });
  ui.empty = element("p", { className: "rs-empty", text: t("Restore saved images or load generated images.", "저장된 이미지를 복원하거나 생성 이미지를 불러오세요.") });
  ui.previewCanvas = element("canvas", { width: 1, height: 1, role: "img",
    "aria-label": t("Full-image live preview", "전체 이미지 라이브 프리뷰") });
  ui.previewPixels = element("output", { className: "rs-preview-pixels" });
  ui.detailPixels = element("output", { className: "rs-preview-pixels" });
  ui.preview = element("figure", { className: "rs-live-preview", hidden: true }, ui.previewCanvas,
    element("figcaption", { className: "rs-preview-tag" }, t("Live Preview", "라이브 프리뷰"), ui.previewPixels));
  ui.detailCanvas = element("canvas", { width: 1, height: 1, hidden: true, role: "img",
    "aria-label": t("ADetailer preview", "ADetailer 프리뷰") });
  const detailTag = element("figcaption", { className: "rs-preview-tag",
    title: t("Drag to move the ADetailer preview.", "드래그하여 ADetailer 프리뷰 창을 이동합니다.") },
    "ADetailer", ui.detailPixels);
  const detailResize = element("span", { className: "rs-preview-resize", "aria-hidden": "true",
    title: t("Drag to resize the preview.", "드래그하여 프리뷰 창 크기를 바꿉니다.") });
  ui.detailPreview = element("figure", { className: "rs-live-preview rs-detail-preview rs-preview-waiting", hidden: true },
    ui.detailCanvas, detailTag, detailResize);
  bindDetailGesture(detailTag, false);
  bindDetailGesture(detailResize, true);
  ui.pointerHint = element("span", { className: "rs-pointer-hint", "aria-hidden": "true" },
    element("span", { text: t("Scroll to zoom", "휠 회전 · 확대/축소") }),
    element("span", { text: t("Double-click to enlarge", "더블클릭 · 크게 보기") }));
  ui.stageFrame = element("div", { className: "rs-image-frame" }, ui.image, ui.empty, ui.preview, ui.detailPreview,
    ui.pointerHint);
  const previewLayout = new ResizeObserver(positionPreview);
  previewLayout.observe(ui.stageFrame);
  previewLayout.observe(ui.image);
  on(ui.image, "load", positionPreview);
  on(ui.image, "pointerenter", showImageHint);
  on(ui.image, "pointerleave", hideImageHint);
  on(ui.stageFrame, "contextmenu", showContextMenu);
  on(ui.image, "wheel", event => {
    if (job) return;
    event.preventDefault();
    clearTimeout(inspectClickTimer);
    const next = clamp(zoom * Math.exp(-event.deltaY / 540), inspect ? 0.15 : 1, 30);
    if (!inspect && next === 1) return resetZoom();
    const image = ui.image.getBoundingClientRect();
    const ratio = 1 - next / zoom;
    pan = [pan[0] + (event.clientX - image.left - image.width / 2) * ratio,
      pan[1] + (event.clientY - image.top - image.height / 2) * ratio];
    zoom = next;
    applyZoom();
  });
  on(ui.image, "pointerdown", event => {
    hideImageHint();
    if (job || event.button !== 0 || (!inspect && zoom <= 1)) return;
    clearTimeout(inspectClickTimer);
    ui.image.setPointerCapture(event.pointerId);
    drag = { pointerId: event.pointerId, start: [event.clientX, event.clientY], origin: [...pan], moved: false };
  });
  on(ui.image, "pointermove", event => {
    if (drag?.pointerId !== event.pointerId) return showImageHint(event);
    const delta = [event.clientX - drag.start[0], event.clientY - drag.start[1]];
    drag.moved ||= Math.hypot(...delta) > 3;
    if (drag.moved) {
      pan = [drag.origin[0] + delta[0], drag.origin[1] + delta[1]];
      applyZoom();
    }
  });
  on(ui.image, "pointerup", event => {
    if (drag?.pointerId !== event.pointerId) return;
    if (!drag.moved && inspect) inspectClickTimer = setTimeout(togglePixelFit, 300);
    drag = null;
  });
  on(ui.image, "lostpointercapture", event => {
    if (drag?.pointerId === event.pointerId) drag = null;
  });
  on(ui.image, "dblclick", () => toggleInspect());
  on(ui.image, "error", () => {
    hideImageHint();
    if (displayedFile()) showStatus(t("The selected image is unavailable.", "선택한 이미지를 열 수 없습니다."), true);
  });

  ui.stageText = element("span", { text: t("Current stage", "현재 단계") });
  ui.restoreBar = element("progress", { max: 1, value: 0, "aria-label": t("Restore progress", "복원 진행률") });
  ui.restoreText = element("span", { className: "rs-restore-progress-text" });
  ui.restoreProgress = element("div", { className: "rs-restore-progress rs-progress-idle" },
    element("span", { text: t("Restore", "복원") }), ui.restoreBar, ui.restoreText);
  ui.overall = element("progress", { max: 1, value: 0, "aria-label": t("Overall progress", "전체 진행률") });
  ui.current = element("progress", { max: 1, value: 0, "aria-label": t("Stage progress", "단계 진행률") });
  ui.overallText = element("span", { className: "rs-percentage" });
  ui.currentText = element("span", { className: "rs-percentage" });
  ui.elapsed = element("time");
  ui.stop = button(t("■ Stop", "■ 중지"), watch(stopPostProcessing), {
    className: "rs-stop", hidden: true, title: t("Stop this ComfyUI post-processing job", "이 ComfyUI 후처리 작업 중지"),
  });
  const progress = element("div", { className: "rs-progress" },
    ui.restoreProgress,
    element("div", { className: "rs-overall-progress" },
      element("span", { text: t("Overall", "전체") }), ui.overall, ui.overallText, ui.elapsed, ui.stop),
    element("div", { className: "rs-stage-progress" }, ui.stageText, ui.current, ui.currentText));

  ui.before = icon("‹", t("Previous image", "이전 이미지"), () => stepGallery(-1));
  ui.after = icon("›", t("Next image", "다음 이미지"), () => stepGallery(1));
  ui.prevPage = button("Page Up", () => goToPage(page - 1), { title: t("Previous page", "이전 페이지") });
  ui.nextPage = button("Page Down", () => goToPage(page + 1), { title: t("Next page", "다음 페이지") });
  ui.firstPage = button("Home", () => goToPage(0), { title: t("First page", "첫 페이지") });
  ui.lastPage = button("End", () => goToPage(Math.ceil(outputList().length / PAGE) - 1),
    { title: t("Last page", "마지막 페이지") });
  ui.thumbnails = element("div", { className: "rs-thumbnails" });
  ui.countText = element("span", { className: "rs-count" });
  ui.pageText = element("span", { className: "rs-page" });
  ui.pageInput = element("input", { type: "number", min: 1, step: 1, className: "rs-page-input",
    "aria-label": t("Gallery page", "갤러리 페이지") });
  function commitPage() {
    if (!outputList().length) return;
    if (ui.pageInput.valueAsNumber !== page + 1) goToPage(ui.pageInput.valueAsNumber - 1);
    ui.pageInput.value = page + 1;
  }
  on(ui.pageInput, "blur", commitPage);
  for (const name of ["keydown", "keyup"]) {
    on(ui.pageInput, name, event => {
      event.stopPropagation();
      if (event.key !== "Enter") return;
      event.preventDefault();
      if (name === "keydown") commitPage();
    });
  }
  ui.inspect = button(`⛶ ${expandLabel}`, () => inspect ? closeStudio() : toggleInspect(true), {
    className: "rs-accent",
    "aria-label": expandLabel,
  });
  ui.expandHelp = element("span", { className: "rs-expand-help", "aria-hidden": "true", text: expandHint });
  ui.zoom = button("1:1", fitToPixels, { className: "rs-zoom" });
  ui.zoomFit = button(t("Fit to Window", "화면 맞춤"), resetZoom, { className: "rs-zoom" });
  ui.save = button(t("Save as…", "다른 이름으로 저장…"), watch(saveImage));
  ui.compareBefore = button("", () => showComparison(true), {
    title: t("View the previous result or the original.", "이전 결과 또는 원본 보기"),
  });
  ui.compareBefore.append(curvedArrow(false), element("span", { text: t("Before", "처리 전") }));
  ui.compareAfter = button("", () => showComparison(false), {
    title: t("View the next result.", "다음 결과 보기"),
  });
  ui.compareAfter.append(element("span", { text: t("After", "처리 후") }), curvedArrow(true));
  const comparison = element("div", { className: "rs-comparison", role: "group",
    "aria-label": t("Compare before and after", "처리 전후 비교") }, ui.compareBefore, ui.compareAfter);
  for (const control of [ui.before, ui.after, ui.inspect, ui.zoom, ui.zoomFit, ui.save]) {
    control.classList.add("rs-primary");
  }
  ui.imageTools = element("div", { className: "rs-image-tools" },
    element("div", { className: "rs-image-actions" }, ui.expandHelp, ui.inspect, ui.zoom, ui.zoomFit, ui.save));
  ui.navigation = element("div", { className: "rs-navigation" }, ui.before, ui.countText, ui.after);
  ui.galleryNavigation = element("div", { className: "rs-gallery-navigation" }, ui.navigation,
    element("div", { className: "rs-page-number" }, ui.pageInput, ui.pageText),
    element("div", { className: "rs-page-buttons" }, ui.prevPage, ui.nextPage, ui.firstPage, ui.lastPage));
  const galleryControls = element("div", { className: "rs-gallery", tabIndex: 0,
    "aria-label": t("Thumbnail gallery", "썸네일 갤러리") }, ui.thumbnails, ui.galleryNavigation);
  const stage = element("main", { className: "rs-stage" }, ui.imageTools, ui.stageFrame, progress);

  ui.sourceFolder = button("", watch(() => selectFolder("source")), { className: "rs-source-folder",
    "aria-label": t("Choose Source Folder…", "원본 폴더 선택…") });
  ui.useDefaultSource = button(t("Use Default Folder", "기본 폴더 사용"), useDefaultSource);
  ui.configuredSources = element("select", { hidden: true, "aria-label": t("Configured folders", "등록된 폴더") });
  on(ui.configuredSources, "change", () => {
    const root = ui.configuredSources.value;
    if (!configuredSources.has(root)) return;
    Object.assign(preferences, { root, folder: "", sourcePath: "" });
    storePreferences();
    renderControls();
  });
  ui.count = restoreCountInput();
  ui.recursive = element("input", { type: "checkbox", checked: preferences.recursive });
  on(ui.recursive, "change", () => {
    preferences.recursive = ui.recursive.checked;
    storePreferences();
  });
  ui.restore = button(t("Restore Images", "이미지 복원"), watch(() => runRestore(false, ui.count)),
    { className: "rs-primary rs-accent" });
  requireMouseClick(ui.restore);
  ui.capture.classList.add("rs-primary");
  const restoreSettings = element("details", { className: "rs-settings" },
    element("summary", { text: t("Source Folder Settings", "원본 폴더 설정") }),
    ui.sourceFolder, ui.useDefaultSource, ui.configuredSources, label(t("Include Subfolders", "하위 폴더 포함"), ui.recursive));
  const restorePanel = element("section", { className: "rs-restore" },
    ui.restore, element("div", { className: "rs-restore-line" }, label(restoreCountLabel, ui.count)),
    restoreSettings, ui.capture, element("p", { className: "rs-panel-message",
      text: t("Load the generated images shown in the ComfyUI output node for post-processing.",
        "ComfyUI 결과 노드에 표시된 생성 이미지를 후처리용으로 불러옵니다.") }));

  ui.baseFreeU = element("input", { type: "checkbox", onchange: updateBaseFreeU });
  ui.baseGeneration = element("section", { hidden: true },
    label(t("FreeU V2 · Base Generation", "FreeU V2 · 기본 생성"), ui.baseFreeU));
  ui.features = element("div", { className: "rs-features" });
  ui.panelMessage = element("p", { className: "rs-panel-message" });
  ui.live = element("input", { type: "checkbox", checked: preferences.live });
  on(ui.live, "change", () => {
    preferences.live = ui.live.checked;
    storePreferences();
    updatePreviewControls();
    if (!preferences.live) clearPreview();
    renderDetailWindow();
  });
  ui.previewOptions = element("div", { className: "rs-preview-options" });
  ui.previewSettings = element("details", { className: "rs-settings", hidden: true },
    element("summary", { text: t("Preview Stages", "프리뷰 단계") }), ui.previewOptions);

  if (!DETAIL_SCALES.includes(preferences.detailScale)) preferences.detailScale = DETAIL_SCALES[1];
  if (!preferences.detailLayout || typeof preferences.detailLayout !== "object") preferences.detailLayout = {};
  ui.detailScale = element("input", { type: "range", id: "rs-detail-scale", min: 0,
    max: DETAIL_SCALES.length - 1, step: 1 });
  ui.detailSizeState = element("output", { className: "rs-panel-message", for: "rs-detail-scale" });
  function selectDetailScale() {
    preferences.detailScale = DETAIL_SCALES[ui.detailScale.valueAsNumber];
    delete preferences.detailLayout.scale;
    storePreferences();
    updatePreviewControls();
    positionPreview();
  }
  on(ui.detailScale, "input", selectDetailScale);
  on(ui.detailScale, "click", () => {
    if (preferences.detailLayout.scale != null) selectDetailScale();
  });
  ui.detailControls = element("div", { className: "rs-detail-controls", hidden: true },
    element("label", { htmlFor: "rs-detail-scale", text: t("ADetailer Window Size", "ADetailer 창 크기") }),
    ui.detailScale, element("div", { className: "rs-detail-scale-labels", "aria-hidden": "true" },
      ...detailSizeLabels.map(text => element("span", { text }))), ui.detailSizeState,
    element("p", { className: "rs-panel-message",
      text: t("Drag the bottom-right corner of the preview window to resize it.",
        "창의 오른쪽 아래 모서리를 끌어 크기를 자유롭게 조절하세요.") }),
    element("p", { className: "rs-panel-message",
      text: t("Set ADetailer processing resolution in the Detailer node.", "ADetailer 보정 해상도는 Detailer 노드에서 설정합니다.") }));
  ui.previewNotice = element("p", { className: "rs-panel-message" });
  const previewControls = element("div", {}, ui.detailControls, ui.previewNotice);
  updatePreviewControls();

  ui.allOff = button(t("Turn Off Graph Switches", "후처리 스위치 끄기"), watch(toggleAll));
  ui.finish = button("", watch(() => finish()), {
    className: "rs-primary rs-accent",
    title: t("Run the enabled post-processing stages on the selected image.", "선택한 이미지에 활성화된 후처리를 실행합니다."),
  });
  ui.finish.append(element("span", { className: "rs-sparkle", text: "✦", "aria-hidden": "true" }),
    element("span", { text: t("Run Post-Processing", "후처리 실행") }));
  ui.storageLocation = element("p", { className: "rs-panel-message rs-storage-location", tabIndex: 0 });
  ui.chooseResultsFolder = button(t("Choose Results Folder…", "결과 폴더 선택…"), watch(() => selectFolder("results")));
  ui.useTemp = button(t("Use Temporary Folder", "임시 폴더 사용"), useComfyTemp);
  ui.resumeHistory = element("input", { type: "checkbox", checked: preferences.resumeHistory });
  on(ui.resumeHistory, "change", () => {
    if (ui.resumeHistory.checked) {
      preferences.resumeHistory = true;
      storePreferences();
    } else {
      ui.resumeHistory.checked = true;
      ui.historyConfirm.showModal();
    }
  });
  for (const control of [ui.chooseResultsFolder, ui.useTemp]) {
    control.prepend(element("span", { className: "rs-storage-check", text: "✓", "aria-hidden": "true" }));
  }
  const resultStorage = element("section", { className: "rs-result-storage" },
    element("div", { className: "rs-storage-actions" }, element("h2", { text: t("Result Storage", "결과 보관") }),
      ui.chooseResultsFolder, ui.useTemp),
    element("div", { className: "rs-storage-details" }, ui.storageLocation,
      label(t("Resume history after restart", "재시작 시 이력 이어보기"), ui.resumeHistory)));
  ui.header.insertBefore(resultStorage, ui.close);
  const panel = element("aside", { className: "rs-panel" }, generationPanel, restorePanel, ui.baseGeneration,
    element("section", {},
      element("h2", { text: t("Post-Processing", "후처리") }), ui.features, ui.panelMessage, ui.allOff),
    element("section", {}, label(t("Live Preview", "라이브 프리뷰"), ui.live), ui.previewSettings, previewControls),
    element("div", { className: "rs-finish" }, ui.generate, ui.finish));
  const footer = element("div", { className: "rs-footer" },
    element("div", { className: "rs-modes" }, ui.restoreTab, ui.generatedTab, ui.resultTab), comparison);
  ui.workspace = element("div", { className: "rs-workspace" }, stage, panel, galleryControls, footer);

  const contextAction = (words, fn) => button(words, watch(async () => { closeContextMenu(); await fn(); }));
  ui.menu = element("div", { className: "rs-context", hidden: true },
    contextAction(t("Save as…", "다른 이름으로 저장…"), saveImage),
    contextAction(t("Copy image", "이미지 복사"), copyImage),
    contextAction(t("View at 1:1", "원본 크기로 보기"), () => {
      if (!inspect) toggleInspect(true);
      fitToPixels();
    }),
    contextAction(t("Image information", "이미지 정보"), showMetadata));
  ui.infoText = element("pre");
  ui.info = element("dialog", { className: "rs-info", "aria-label": t("Image information", "이미지 정보") },
    ui.infoText, button(t("Close", "닫기"), () => ui.info.close()));
  ui.historyConfirm = element("dialog", { className: "rs-info rs-history-confirm",
    "aria-label": t("Turn off history resume", "이력 이어보기 끄기") },
    element("p", { text: t(
      "Turning this off deletes the saved history used after restart. This session's results and image files remain available. Continue?",
      "이 옵션을 끄면 재시작용 이력이 즉시 삭제됩니다. 현재 세션의 결과와 이미지 파일은 계속 사용할 수 있습니다. 계속하시겠습니까?") }),
    element("div", {},
      button(t("No", "아니오"), () => ui.historyConfirm.close(), { autofocus: true }),
      button(t("Yes", "예"), () => { ui.historyConfirm.close(); disableHistoryResume(); })));
  dialog.append(ui.header, ui.workspace, ui.menu, ui.info, ui.historyConfirm);
  on(dialog, "click", event => {
    if (!ui.menu.contains(event.target)) closeContextMenu();
    if (!ui.previewSettings.contains(event.target)) ui.previewSettings.open = false;
  });
  on(dialog, "cancel", event => {
    if (ui.info.open || ui.historyConfirm.open) return;
    event.preventDefault();
    if (!ui.menu.hidden) closeContextMenu();
    else if (inspect) toggleInspect(false);
    else closeStudio();
  });
  on(dialog, "keydown", event => {
    if (ui.info.open || ui.historyConfirm.open || event.target.matches("input, textarea, select") ||
        event.altKey || event.ctrlKey || event.metaKey) return;
    if (inspect && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
      event.preventDefault();
      event.stopPropagation();
      stepInspectionZoom(event.key === "ArrowUp" ? 1 : -1);
      return;
    }
    const focusThumb = Boolean(event.target.closest(".rs-thumb"));
    if (galleryControls.contains(event.target)) {
      const destination = { Home: 0, End: Math.ceil(outputList().length / PAGE) - 1, PageUp: page - 1, PageDown: page + 1 };
      if (Object.hasOwn(destination, event.key)) {
        event.preventDefault();
        event.stopPropagation();
        goToPage(destination[event.key], focusThumb);
        return;
      }
    }
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      event.stopPropagation();
      stepGallery(event.key === "ArrowLeft" ? -1 : 1, focusThumb);
    }
  }, true);
}

async function showStudio() {
  if (!dialog) makeInterface();
  if (dialog.open || openingStudio) return;
  openingStudio = true;
  try { await refreshServerSession(); } finally { openingStudio = false; }
  const previous = context;
  context = null;
  ui.target.hidden = true;
  dialog.showModal();
  renderGallery();
  if (generation) renderGenerationProgress(generation);
  else renderProgress(job?.progress);
  renderRestoreProgress();
  clearInterval(workflowTimer);
  workflowTimer = setInterval(() => {
    if (!dialog.open) return;
    if (generation) renderGenerationProgress(generation);
    refreshWorkflow();
  }, 2200);
  const [definitionStatus, historyStatus] = await Promise.allSettled([
    request("/object_info"), restoreSavedHistory(), loadConfiguredSources(), refreshWorkflow(previous),
  ]);
  updatePreviewControls();
  if (definitionStatus.status === "fulfilled") objectInfo = definitionStatus.value;
  renderControls();
  if (definitionStatus.status === "rejected") showError(definitionStatus.reason);
  if (historyStatus.status === "rejected") showError(historyStatus.reason);
  if (generation) updateGenerationStatus(generation);
}

const toolbarButtons = [
  ["restore", t("Restore", "복원"), t("Restore saved images to the output node", "저장된 이미지를 결과 노드에 복원"),
    "pi-refresh", watch(event => runRestore(true, event?.currentTarget?.parentElement?.querySelector(":scope > .vf-toolbar-count")))],
  ["previous", "", t("Previous restored page", "이전 복원 페이지"),
    "pi-angle-left", toolbarAction(() => moveCanvasPage(-1))],
  ["next", "", t("Next restored page", "다음 복원 페이지"),
    "pi-angle-right", toolbarAction(() => moveCanvasPage(1))],
  ["finish", "", t("Run post-processing on the selected image", "선택 이미지에 후처리 실행"),
    "pi-sparkles", toolbarAction(finishOnCanvas)],
  ["original", t("Original", "원본"), t("View the original image", "원본 이미지 보기"),
    "pi-external-link", toolbarAction(openCanvasOriginal)],
  ["panel", "Visual Finisher", t("Open Visual Finisher", "Visual Finisher 열기"),
    "pi-images", watch(showStudio)],
].map(([key, label, tooltip, icon, onClick]) => ({
  label: label || undefined,
  tooltip,
  icon: `pi ${icon} vf-toolbar-icon vf-toolbar-icon-${key}`,
  class: `vf-toolbar-button vf-toolbar-${key}`,
  onClick,
}));

const finishSelectedImage = toolbarAction(() => {
  const node = selectedCanvasOutput();
  if (canvasImageFile(node)?.filename) return finishOnCanvas(node);
});

function styleSelectionToolbox() {
  const control = document.querySelector('[data-testid="selection-toolbox"] .vf-selection-finish-icon')?.closest("button");
  if (!control || control.classList.contains("vf-selection-finish")) return;
  control.classList.add("vf-selection-finish");
  control.setAttribute("aria-label", selectionFinishLabel);
  control.dataset.vfLabel = selectionFinishLabel;
  let checkedNode;
  let checkedRevision = -1;
  let checkedWorkflow;

  function refreshSelection() {
    if (!control.isConnected) {
      clearInterval(timer);
      return;
    }
    const node = selectedCanvasOutput();
    const workflow = workflowKey();
    const revision = toolboxRevision;
    if (node !== checkedNode || revision !== checkedRevision || workflow !== checkedWorkflow) {
      checkedNode = node;
      checkedRevision = revision;
      checkedWorkflow = workflow;
      control.classList.remove("vf-selection-finish-ready");
      if (node) Promise.resolve().then(() => app.graphToPrompt(node.graph)).then(({ output }) => {
        if (!control.isConnected || revision !== toolboxRevision || node !== selectedCanvasOutput() ||
            workflow !== workflowKey()) return;
        const target = discover(output).find(item => item.id === String(node.id));
        control.classList.toggle("vf-selection-finish-ready", hasImageStage(output, target));
      }).catch(() => { /* A disconnected or changing graph remains ineligible. */ });
    }
    const hasImage = Boolean(canvasImageFile(node)?.filename);
    const ready = !job && !restoring && !choosingFolder && !toolbarBusy && hasImage;
    const disabled = String(!ready);
    if (control.getAttribute("aria-disabled") !== disabled) control.setAttribute("aria-disabled", disabled);
    const title = hasImage ? selectionFinishLabel : selectImageHint;
    if (control.title !== title) control.title = title;
  }
  // Canvas thumbnail navigation updates imageIndex without changing the selected node.
  const timer = setInterval(refreshSelection, 120);
  refreshSelection();
}

function styleActionBar(stylesheet) {
  const selector = '[data-testid="action-bar-buttons"]';
  function markOutline(container) {
    const first = container.querySelector(":scope > .vf-toolbar-count");
    const last = container.querySelector(":scope > .vf-toolbar-panel");
    let outline = container.querySelector(":scope > .vf-toolbar-outline");
    if (!first || !last) {
      if (outline) outline.hidden = true;
      return;
    }
    container.classList.add("vf-toolbar-outline-host");
    if (!outline) {
      outline = element("span", { className: "vf-toolbar-outline", "aria-hidden": "true" });
      container.append(outline);
    }
    const children = [...container.children];
    const group = children.slice(children.indexOf(first) + 1, children.indexOf(last) + 1);
    outline.hidden = !group.length || group.some(node => !node.matches(".vf-toolbar-button, .vf-toolbar-legacy"));
    if (outline.hidden) return;
    outline.style.left = `${first.offsetLeft - 2}px`;
    outline.style.width = `${last.offsetLeft + last.offsetWidth - first.offsetLeft + 4}px`;
  }
  function markButtons() {
    for (const container of document.querySelectorAll(selector)) {
      const buttons = [...container.children].filter(node => node.tagName === "BUTTON");
      for (const action of toolbarButtons) {
        const key = action.icon.split(" ").at(-1);
        const control = buttons.find(button => button.querySelector(`.${key}`) || button.classList.contains(action.class.split(" ").at(-1)));
        if (control) {
          control.classList.add(...action.class.split(" "));
          control.setAttribute("aria-label", action.label || action.tooltip);
          if (control.classList.contains("vf-toolbar-restore")) {
            requireMouseClick(control);
            const input = container.querySelector(":scope > .vf-toolbar-count") ?? restoreCountInput("vf-toolbar-count");
            if (control.previousElementSibling !== input) control.before(input);
          }
        }
      }
      // Hide the old five-button group only when our replacements are present.
      if (!buttons.some(button => button.classList.contains("vf-toolbar-finish"))) {
        markOutline(container);
        continue;
      }
      const legacyLabels = ["Restore", "◀", "▶", "✨", "원본"];
      const legacyIcons = [".pi-refresh", ".pi-angle-left", ".pi-angle-right", ".pi-sparkles", ".pi-external-link"];
      for (let start = 0; start <= buttons.length - legacyLabels.length; start++) {
        const group = buttons.slice(start, start + legacyLabels.length);
        if (group.every((button, i) => !button.classList.contains("vf-toolbar-button") &&
          button.textContent.trim() === legacyLabels[i] && button.querySelector(legacyIcons[i]))) {
          for (const button of group) button.classList.add("vf-toolbar-legacy");
          break;
        }
      }
      markOutline(container);
    }
  }
  const toolboxSelector = '[data-testid="selection-toolbox"]';
  new MutationObserver(records => {
    if (records.some(record => record.target.closest?.(selector) ||
      [...record.addedNodes].some(node => node.matches?.(selector) || node.querySelector?.(selector)))) markButtons();
    if (records.some(record => record.target.closest?.(toolboxSelector) ||
      [...record.addedNodes].some(node => node.matches?.(toolboxSelector) || node.querySelector?.(toolboxSelector)))) styleSelectionToolbox();
  }).observe(document.body, { subtree: true, childList: true });
  on(stylesheet, "load", markButtons);
  on(window, "resize", markButtons);
  markButtons();
  styleSelectionToolbox();
}

app.registerExtension({
  name: "FOR.RestoreStudio.v04",
  actionBarButtons: toolbarButtons,
  commands: [{
    id: selectionFinishCommand, label: selectionFinishLabel,
    icon: "pi pi-sparkles vf-selection-finish-icon", function: finishSelectedImage,
  }],
  getSelectionToolboxCommands(item) {
    const node = selectedCanvasOutput();
    return node && item.id === node.id && item.graph === node.graph ? [selectionFinishCommand] : [];
  },
  setup() {
    const css = new URL("./studio.css", import.meta.url);
    css.searchParams.set("v", `${VERSION}-revised`);
    const stylesheet = element("link", { rel: "stylesheet", href: css.href });
    styleActionBar(stylesheet);
    document.head.append(stylesheet);
    api.addEventListener("graphChanged", () => {
      toolboxRevision++;
      if (dialog?.open) refreshWorkflow();
    });
    api.addEventListener("reconnecting", () => {
      reconnecting = true;
      if (dialog?.open && gallery === "results") {
        closeContextMenu();
        if (ui.info.open) ui.info.close();
        renderGallery();
      }
    });
    api.addEventListener("reconnected", watch(async () => {
      void recoverGeneration();
      if (!ui) {
        reconnecting = false;
        return;
      }
      await sessionRequest?.catch(() => {});
      await refreshServerSession();
      renderGallery();
      if (dialog.open) await restoreSavedHistory();
    }));
    for (const type of ["execution_start", "execution_cached", "progress", "progress_state", "executed",
      "execution_success", "execution_error", "execution_interrupted"]) {
      api.addEventListener(type, ({ detail }) => generationEvent(type, detail));
    }
    api.addEventListener("status", ({ detail }) => {
      if (detail?.exec_info?.queue_remaining === 0) void recoverGeneration();
    });
    api.addEventListener("executed", () => {
      if (dialog?.open && !job) setTimeout(() => {
        if (dialog.open && !job) renderGallery();
      }, 0);
    });
  },
});
