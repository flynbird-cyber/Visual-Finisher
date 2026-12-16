import { app } from "../../scripts/app.js";
import { api } from "../../scripts/api.js";
const DETAIL_SLOTS = 8;
// FaceDetailer widget defaults in the approved Advanced workflow. Preserve
// prompts, selected model, per-slot switch and seed when resetting a slot.
const FACE_BASE = Object.freeze({
  "guide_size": 1024,
  "guide_size_for": true,
  "max_size": 1024,
  "control_after_generate": "randomize",
  "steps": 20,
  "cfg": 7,
  "sampler_name": "euler_ancestral",
  "scheduler": "karras",
  "denoise": 0.5,
  "feather": 5,
  "noise_mask": true,
  "force_inpaint": true,
  "bbox_threshold": 0.5,
  "bbox_dilation": 15,
  "bbox_crop_factor": 3,
  "sam_detection_hint": "center-1",
  "sam_dilation": 0,
  "sam_threshold": 0.93,
  "sam_bbox_expansion": 0,
  "sam_mask_hint_threshold": 0.7,
  "sam_mask_hint_use_negative": "False",
  "drop_size": 10,
  "wildcard": "",
  "cycle": 1,
  "inpaint_model": false,
  "noise_mask_feather": 20,
  "tiled_encode": false,
  "tiled_decode": false
});
const FACE_EXTRA = Object.freeze({ ...FACE_BASE, ...{"cfg": 8, "bbox_dilation": 10} });
function detailReset(field, control, index, count) {
  const profile = index < 4 ? FACE_BASE : FACE_EXTRA;
  const candidate = profile[field];
  if(count===DETAIL_SLOTS && control.node.type==="FaceDetailer" &&
      Object.hasOwn(profile,field) && typeof candidate===typeof control.initial &&
      (!control.choices || control.choices.includes(candidate)) &&
      !(candidate < control.spec.min || candidate > control.spec.max)) return candidate;
  return field==="guide_size" && count===DETAIL_SLOTS ? detailGuideDefault(control.spec) : control.defaultValue;
}
const DETAIL_GUIDE_SIZE = 1024;
// The eight-slot preset is an initial value only. Custom node limits still apply.
function detailGuideDefault(spec) {
  if (DETAIL_GUIDE_SIZE < spec?.min || DETAIL_GUIDE_SIZE > spec?.max) return spec?.default;
  return DETAIL_GUIDE_SIZE;
}
const { batchSizeNode, choosePanelTarget, discover, featureStates, FEATURES, findBaseFreeU, generationStages, hasImageStage, makePlan,
  parameterSources, planConnection, reuseDynamicMetadata, sharedInputs, generationIssue, ancestors, activeInputs } = (() => {
  const FEATURES = Object.freeze({
    hires: { label: "Hires fix", nodes: ["ImageScale", "ImageScaleBy", "ImageUpscaleWithModel", "KSampler", "KSamplerAdvanced"] },
    refiner: { label: "Refiner", nodes: ["KSampler", "KSamplerAdvanced"] },
    detailer: { label: "ADetailer", nodes: ["FaceDetailer", "DetailerForEach", "DetailerForEachPipe", "FaceDetailerPipe"] },
    freeu: { label: "FreeU V2", nodes: ["FreeU_V2"] },
    dynamic: { label: "Dynamic Prompts", nodes: ["DPRandomGenerator"] },
    ultimate: { label: "Ultimate SD Upscale", nodes: ["UltimateSDUpscale", "UltimateSDUpscaleNoUpscale"] },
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
    if (node?.class_type === "RestoreStudioDetailSwitch")
      return {group:"detailer-part",state:node.inputs.enabled,legacy:false};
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
      if (visiting.has(id)) throw new Error(t(338));
      if (visited.has(id)) return;
      if (!prompt[id]) throw new Error(t(339));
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
    if (target.boundary && !target.legacy) {
      for (const id of ancestors(prompt, target.boundary)) {
        if (gateOf(prompt[id])?.group === "dynamic") active.add(id);
      }
    }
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

  function parameterSources(prompt, target) {
    if (!target) return {};
    const samplerTypes = ["KSampler", "KSamplerAdvanced"];
    const checkpointTypes = ["CheckpointLoaderSimple", "CheckpointLoader"];
    const field = (id, name) => id ? { id, field: name } : null;
    const unique = (ids, types) => {
      const matches = [...ids].filter(id => types.includes(prompt[id].class_type));
      return matches.length === 1 ? matches[0] : null;
    };
    const upstream = (id, input, inputsOf) => {
      const link = prompt[id]?.inputs?.[input];
      return isLink(link) ? ancestors(prompt, link[0], new Set(), inputsOf) : new Set();
    };
    const stepSource = id => {
      const steps = prompt[id]?.inputs?.steps;
      if (!isLink(steps)) return field(id, "steps");
      const [source, slot] = steps;
      if (slot !== 0) return null;
      const type = prompt[source]?.class_type;
      if (type === "RestoreStudioSamplingSteps") return field(source, "steps");
      if (type === "PrimitiveInt") return field(source, "value");
      return null;
    };
    try {
      const basePath = ancestors(prompt, target.boundary ?? target.id, new Set(), activeInputs);
      const baseSampler = unique(basePath, samplerTypes);
      const size = unique(upstream(baseSampler, "latent_image", activeInputs), [...BASE_ONLY]);
      const checkpoint = unique(upstream(baseSampler, "model", node =>
        gateOf(node) ? activeInputs(node) : [node.inputs?.model]), checkpointTypes);
      const hiresGates = target.boundary ? gatesIn(prompt, target).filter(gate => gate.group === "hires") : [];
      const activeHires = hiresGates.filter(gate => gate.state === true);
      const hires = activeHires.length === 1 ? activeHires[0] : hiresGates.length === 1 ? hiresGates[0] : null;
      const hiresPath = hires ? branchNodes(prompt, hires, target.boundary, true).filter(id => !basePath.has(id)) : [];
      const hiresSampler = unique(hiresPath, samplerTypes);
      const hiresLatent = upstream(hiresSampler, "latent_image", activeInputs);
      const scalePath = hiresSampler ? hiresPath.filter(id => hiresLatent.has(id)) : hiresPath;
      const hiresScale = unique(scalePath, ["ImageScaleBy"]);
      return {
        baseSampler, hiresSampler, hasHires: hiresGates.length > 0, width: field(size, "width"), height: field(size, "height"), steps: stepSource(baseSampler),
        cfg: field(baseSampler, "cfg"),
        seed: field(baseSampler, prompt[baseSampler]?.class_type === "KSamplerAdvanced" ? "noise_seed" : "seed"),
        checkpoint: field(checkpoint, "ckpt_name"), scale: field(hiresScale, "scale_by"),
        hiresSteps: stepSource(hiresSampler), denoise: field(hiresSampler, "denoise"),
      };
    } catch {
      return {};
    }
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
      const required = info.input?.required ?? {};
      const fields = new Set([...Object.keys(required), ...Object.keys(node.inputs ?? {})]);
      for (const key of fields) {
        if (!MODEL_INPUT.test(key)) continue;
        const value = node.inputs?.[key];
        if (isLink(value)) continue;
        const definition = required[key] ?? info.input?.optional?.[key];
        const options = Array.isArray(definition?.[0]) ? definition[0] : definition?.[1]?.options;
        if (Array.isArray(options) && (typeof value !== "string" || !value.trim() || !options.includes(value))) {
          return { id, field: key, node: titleOf(node), value: typeof value === "string" ? value : "" };
        }
      }
    }
    return null;
  }

  function generationIssue(prompt, id, info) {
    if (!prompt?.[id]) return "";
    // Check only the selected output's image input. No post-processing stage is required.
    const output = prompt[id];
    if (OUTPUTS.has(output.class_type) && output.inputs?.images == null) {
      return t(57, id);
    }
    let path;
    try { path = ancestors(prompt, id, new Set(), activeInputs); }
    catch (error) { return error.message; }
    // The chosen output's active branches only. An unselected loader must not
    // block a working path. Check even if object_info is temporarily absent.
    for (const key of path) {
      const node = prompt[key];
      const type = node.class_type;
      const known = Object.hasOwn(modelFolders, type);
      if (known && info && !info[type]) return installationHint([type]);
      const missing = invalidModel(prompt, [key], info);
      const inputs = node.inputs ?? {};
      const empty = known && Object.entries(inputs).some(([name, value]) =>
        MODEL_INPUT.test(name) && !isLink(value) && (value == null || (typeof value === "string" && !value.trim())));
      const noCheckpoint = ["CheckpointLoader", "CheckpointLoaderSimple"].includes(type) && inputs.ckpt_name == null;
      if (missing || empty || noCheckpoint) {
        return t(58) + " · #" + key + " · " +
          modelHint(type, missing?.value);
      }
    }
    return "";
  }

  function directImageStage(node) {
    if (node?.class_type === "FaceDetailer") return "detailer";
    if (FEATURES.ultimate.nodes.includes(node?.class_type)) return "ultimate";
    return null;
  }

  function directImagePath(prompt, target) {
    const path = new Set();
    if (!target || target.reason) return path;
    let link = prompt[target.id]?.inputs?.images;
    const seen = new Set();
    while (isLink(link) && !seen.has(link[0])) {
      seen.add(link[0]);
      const node = prompt[link[0]];
      if (node?.class_type === "RestoreStudioImageStage") link = node.inputs.on_false;
      else {
        const group = directImageStage(node);
        if (!group || link[1] !== 0) break;
        path.add(group);
        link = node.inputs.image ?? node.inputs.upscaled_image;
      }
    }
    return path;
  }

  function featureStates(prompt, target, objectInfo) {
    const directImages = directImagePath(prompt, target);
    const gates = target?.boundary ? gatesIn(prompt, target) : [];
    const stop = new Set([target?.boundary]);
    const reachable = target?.boundary ? ancestors(prompt, target.id, stop) : [];
    const active = target?.boundary ? ancestors(prompt, target.id, stop, activeInputs) : new Set();
    if (target?.boundary && !target.legacy) {
      for (const id of ancestors(prompt, target.boundary, new Set(), activeInputs)) {
        if (gateOf(prompt[id])?.group === "dynamic") active.add(id);
      }
    }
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
        reuse: directImages.has(key),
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
      throw new Error(t(340));
    }
    node.inputs.autorefresh = "No";
  }

  function decodeJson(value) {
    try { return parseGenerationJson(value || "{}"); } catch { return {}; }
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
    if (!target?.boundary) throw new Error(target?.reason || t(341));
    if (!reference?.filename || !["output", "input", "temp", "studio"].includes(reference.type)) {
      throw new Error(t(342));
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
        if (slot !== 0) throw new Error(t(343));
        return [source, 0];
      }
      if (visiting.has(id)) throw new Error(t(338));
      const node = prompt[id];
      if (!node) throw new Error(t(339));
      const gate = gateById.get(id);
      const chain = new Set([...visiting, id]);
      if (gate) {
        const on = gate.state;
        if (slot !== 0 || typeof on !== "boolean") throw new Error(t(344));
        if (!on || (!gate.direct && node.class_type !== "RestoreStudioDetailSwitch")) {
          const branch = node.inputs[gate.direct ?? (on ? "on_true" : "on_false")];
          if (!isLink(branch)) {
            // Prompt gates may pass through plain text directly.
            if (!on && gate.group === "dynamic" && typeof branch === "string") return branch;
            throw new Error(t(on ? 345 : 346, FEATURES[gate.group]?.label ?? "ADetailer"));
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
    if (!isLink(images) || images[0] === source) throw new Error(t(347));
    const result = freshId();
    prompt[result] = { class_type: "RestoreStudioTemporaryResult", inputs: { images, reference: fileReference, job } };
    const keep = ancestors(prompt, result);
    if (!keep.has(source) || keep.has(boundary) || baseSampling.some(id => keep.has(id))
        || [...keep].some(id => BASE_ONLY.has(prompt[id].class_type))) {
      throw new Error(t(348));
    }

    const unavailable = [...keep].find(id => !isRegistered(prompt[id].class_type, objectInfo));
    if (unavailable) throw new Error(installationHint([prompt[unavailable].class_type]));
    const model = invalidModel(prompt, keep, objectInfo);
    if (model) throw new Error(t(58) + " · " +
      modelHint(prompt[model.id].class_type, model.value));

    const stages = [...keep].flatMap(id => {
      const node = prompt[id];
      let group = labels.get(id);
      if (!group && target.legacy) {
        group = Object.keys(FEATURES).find(key => ["detailer", "freeu", "dynamic", "ultimate"].includes(key) && isOperation(node, key));
      }
      return group ? [{ id, group, name: titleOf(node), weighted: SAMPLERS.has(node.class_type) }] : [];
    });
    const imageStage = stages.some(stage => IMAGE_STAGES.includes(stage.group));
    if (!imageStage) throw new Error(t(349));
    return { prompt: Object.fromEntries([...keep].map(id => [id, prompt[id]])), target: target.id, result, stages };
  }

  function generationStages(prompt, target) {
    const path = ancestors(prompt, target.id, new Set(), activeInputs);
    const groups = new Map();
    if (target.boundary) {
      for (const gate of gatesIn(prompt, target)) {
        if (gate.state && ["hires", "refiner", "ultimate"].includes(gate.group)) {
          for (const id of operationsInBranch(prompt, gate, target.boundary)) groups.set(id, gate.group);
        }
      }
    }
    return [...path].map(id => {
      const node = prompt[id];
      const group = isOperation(node, "detailer") ? "detailer" : groups.get(id);
      return { id, group, name: titleOf(node), weighted: true, sampler: SAMPLERS.has(node.class_type) };
    });
  }

  function sharedInputs(prompt, outputId) {
    const shared = new Set();
    for (const other of discover(prompt)) {
      if (other.id !== outputId && !other.reason) {
        for (const id of ancestors(prompt, other.id)) shared.add(id);
      }
    }
    return shared;
  }

  // Build a patch against the selected API output before touching LiteGraph.
  // New IDs are local to the patch. LiteGraph assigns the real IDs on insertion.
  function planConnection(original, outputId, key, info, selection) {
    const target = discover(original).find(item => item.id === outputId);
    const unsupported = () => {
      throw new Error(t(59));
    };
    if (!target || target.reason || target.legacy || !info) unsupported();
    const prompt = structuredClone(original);
    const shared = sharedInputs(original, outputId);
    const added = new Map();
    const edits = new Map();
    const titles = new Map();
    const read = link => isLink(link) ? prompt[link[0]] : null;
    const same = (a, b) => isLink(a) && isLink(b) && a[0] === b[0] && a[1] === b[1];
    function write(id, field, value) {
      const node = prompt[id];
      if (!node || value == null) unsupported();
      const old = node.inputs[field];
      if (old === value || same(old, value)) return;
      if (shared.has(id)) throw new Error(t(60));
      if (isLink(value) && !read(value)) unsupported();
      node.inputs[field] = value;
      if (!edits.has(id)) edits.set(id, new Map());
      edits.get(id).set(field, value);
    }
    function create(type, inputs) {
      if (!isRegistered(type, info)) throw new Error(installationHint([type]));
      const id = "vf-new-" + added.size;
      if (prompt[id]) unsupported();
      prompt[id] = { class_type: type, inputs: {} };
      added.set(id, type);
      for (const [field, value] of Object.entries(inputs)) write(id, field, value);
      return [id, 0];
    }
    const existing = featureStates(prompt, target, info).find(item => item.key === key);
    if (existing?.switches.length || existing?.direct || (key === "baseFreeU" && findBaseFreeU(prompt, target))) {
      throw new Error(t(61));
    }
    const needs = connectionNeeds(key, info, existing?.reuse);
    if (needs.missing.length) throw new Error(installationHint(needs.missing));
    const modelName = selection || needs.preferred;
    if (needs.model && !needs.options.includes(modelName)) throw new Error(modelHint(needs.model));
    const inputs = prompt[outputId].inputs;
    let cursor = inputs.images;
    const stages = [];
    // Trace only bypasses to find the correct insertion point, regardless of which switches are on.
    while (read(cursor)) {
      const node = read(cursor);
      const direct = directImageStage(node);
      if (!direct && node.class_type !== "RestoreStudioImageStage") break;
      const stage = direct || node.inputs.stage;
      if (cursor[1] !== 0 || !IMAGE_STAGES.includes(stage) || stages.some(item => item.key === stage)) unsupported();
      if (direct) {
        // Wrap an existing user's operation without replacing its model or any of its widgets.
        const image = node.inputs.image ?? node.inputs.upscaled_image;
        if (!read(image) || !isRegistered(node.class_type, info)) unsupported();
        const wrapper = create("RestoreStudioImageStage", { stage, on_false: image, on_true: cursor, enabled: true });
        replaceFeed(stages[0], cursor, wrapper);
        cursor = wrapper;
      }
      stages.unshift({ key: stage, id: cursor[0] });
      cursor = read(cursor).inputs.on_false;
    }
    for (let i = 1; i < stages.length; i++) {
      if (IMAGE_STAGES.indexOf(stages[i - 1].key) >= IMAGE_STAGES.indexOf(stages[i].key)) unsupported();
    }
    const anchor = read(cursor)?.class_type === "RestoreStudioAnchor";
    if (target.boundary && (!anchor || target.boundary !== cursor[0])) unsupported();
    const decoded = anchor ? read(cursor).inputs.image : cursor;
    const decoder = read(decoded);
    if (!["VAEDecode", "VAEDecodeTiled"].includes(decoder?.class_type)) unsupported();
    const { baseSampler } = parameterSources(prompt, { ...target, boundary: decoded[0] });
    const sample = prompt[baseSampler]?.inputs;
    if (!sample || !read(sample.model) || !read(sample.positive) || !read(sample.negative)) unsupported();
    const baseModel = read(sample.model).class_type === "RestoreStudioModelStage"
      ? read(sample.model).inputs.on_false : sample.model;
    const vae = decoder.inputs.vae;
    if (!read(baseModel) || !read(vae)) unsupported();

    function replaceFeed(next, old, link) {
      if (!next) return write(outputId, "images", link);
      const stage = prompt[next.id];
      if (!same(stage.inputs.on_false, old)) unsupported();
      if (stage.inputs.on_true != null) {
        const branch = branchNodes(prompt, { id: next.id }, old[0]);
        const roots = branch.flatMap(id => Object.entries(prompt[id].inputs)
          .filter(([, value]) => same(value, old)).map(([field]) => ({ id, field })));
        const bypass=roots.find(r=>r.field==="on_false" && prompt[r.id].class_type==="RestoreStudioDetailSwitch");
        const face=roots.find(r=>r.field==="image" && prompt[r.id].class_type==="FaceDetailer");
        if (roots.length===2 && bypass && face && prompt[bypass.id].inputs.on_true?.[0]===face.id) {
          write(bypass.id,"on_false",link);
          write(face.id,"image",link);
        } else {
          if (roots.length !== 1 || !["image", "pixels", "upscaled_image"].includes(roots[0].field)) unsupported();
          write(roots[0].id, roots[0].field, link);
        }
      }
      write(next.id, "on_false", link);
    }
    if (!anchor) {
      if (target.boundary || [...ancestors(prompt, outputId)].some(id => prompt[id].class_type === "RestoreStudioAnchor")) unsupported();
      cursor = create("RestoreStudioAnchor", { image: decoded });
      replaceFeed(stages[0], decoded, cursor);
      target.boundary = cursor[0];
    }

    function connectFreeU(id) {
      const link = prompt[id].inputs.model;
      const source = read(link);
      if (!source) unsupported();
      const gate = source.class_type === "RestoreStudioModelStage";
      if (gate && (source.inputs.stage !== "freeu" || source.inputs.on_true != null)) unsupported();
      const originalModel = gate ? source.inputs.on_false : link;
      const direct = read(originalModel)?.class_type === "FreeU_V2";
      const raw = direct ? read(originalModel).inputs.model : originalModel;
      if (!read(raw)) unsupported();
      const adjusted = direct ? originalModel : create("FreeU_V2", { model: raw, b1: 1.3, b2: 1.4, s1: 0.9, s2: 0.2 });
      const switchLink = gate ? link : create("RestoreStudioModelStage", { stage: "freeu" });
      write(switchLink[0], "on_false", raw);
      write(switchLink[0], "on_true", adjusted);
      write(switchLink[0], "enabled", true);
      write(id, "model", switchLink);
    }

    function connectPrompts() {
      const path = [...ancestors(prompt, outputId)];
      const used = new Set();
      for (const polarity of ["positive", "negative"]) {
        const encoder = sample[polarity];
        if (read(encoder)?.class_type !== "CLIPTextEncode" || used.has(encoder[0])) unsupported();
        used.add(encoder[0]);
        const text = read(encoder).inputs.text;
        const gates = path.filter(id => prompt[id].class_type === "RestoreStudioTextStage" &&
          (same([id, 0], text) || same(prompt[id].inputs.on_false, text)));
        if (gates.length > 1) unsupported();
        const gate = gates[0];
        if (gate && (prompt[gate].inputs.on_true != null || prompt[gate].inputs.stage !== "dynamic")) unsupported();
        let raw = gate ? prompt[gate].inputs.on_false : text;
        if (typeof raw === "string") raw = create("PrimitiveStringMultiline", { value: raw });
        if (!read(raw)) unsupported();
        let random = raw;
        if (read(raw).class_type === "DPRandomGenerator") {
          raw = read(raw).inputs.text;
          if (typeof raw === "string") raw = create("PrimitiveStringMultiline", { value: raw });
          if (!read(raw)) unsupported();
        } else {
          // Match the Advanced workflow's editable pair, including metadata recording.
          random = create("DPRandomGenerator", {
            text: literalText(raw, prompt) ?? raw, seed: randomSeedValue(), autorefresh: "No", save_to_metadata: "Yes",
          });
        }
        const switchLink = gate ? [gate, 0] : create("RestoreStudioTextStage", { stage: "dynamic" });
        if (!gate) titles.set(switchLink[0], polarity === "positive"
          ? VF_EN["062"]
          : VF_EN["063"]);
        write(switchLink[0], "on_false", raw);
        write(switchLink[0], "on_true", random);
        write(switchLink[0], "enabled", true);
        write(encoder[0], "text", switchLink);
      }
    }

    function resampler(group) {
      const stage = stages.find(item => item.key === group);
      if (!stage) return;
      const found = branchNodes(prompt, stage, target.boundary).filter(id =>
        ["KSampler", "KSamplerAdvanced", "FaceDetailer", ...FEATURES.ultimate.nodes].includes(prompt[id].class_type));
      if (group==="detailer" && [4,DETAIL_SLOTS].includes(found.length) && read(prompt[stage.id].inputs.on_true)?.class_type==="RestoreStudioDetailSwitch") {
        const first=found.find(id=>same(prompt[id].inputs.image,prompt[stage.id].inputs.on_false));
        if(first) return first;
      }
      if (found.length > 1) unsupported();
      return found[0];
    }

    function addImageStage(group) {
      const current = stages.find(item => item.key === group);
      const next = stages.find(item => IMAGE_STAGES.indexOf(item.key) > IMAGE_STAGES.indexOf(group));
      const image = current ? prompt[current.id].inputs.on_false : next ? prompt[next.id].inputs.on_false : inputs.images;
      if (!read(image) || (current && prompt[current.id].inputs.on_true != null)) unsupported();
      const refiner = group === "detailer" && resampler("refiner");
      const { positive, negative } = refiner ? prompt[refiner].inputs : sample;
      const common = { model: baseModel, positive, negative, vae };
      const sampling = { seed: randomSeedValue(), steps: 20, cfg: 7, sampler_name: "euler_ancestral", scheduler: "karras" };
      let result;
      if (group === "detailer") {
        const clip = read(positive)?.inputs.clip ?? read(sample.positive).inputs.clip;
        if (!read(clip)) unsupported();
        const bbox_detector = create("UltralyticsDetectorProvider", { model_name: modelName });
        // Leave guide_size, max_size and force_inpaint at FaceDetailer's own defaults.
        result = create("FaceDetailer", {
          ...common, image, clip, bbox_detector, guide_size_for: true,
          ...sampling, denoise: 0.5, feather: 5, noise_mask: true, bbox_threshold: 0.5,
          bbox_dilation: 15, bbox_crop_factor: 3, sam_detection_hint: "center-1", sam_dilation: 0, sam_threshold: 0.93,
          sam_bbox_expansion: 0, sam_mask_hint_threshold: 0.7, sam_mask_hint_use_negative: "False", drop_size: 10,
          wildcard: "", cycle: 1, inpaint_model: false, noise_mask_feather: 20, tiled_encode: false, tiled_decode: false,
        });
      } else if (group === "ultimate") {
        const extra = needs.model ? { image, upscale_model: create("UpscaleModelLoader", { model_name: modelName }) }
          : { upscaled_image: image };
        result = create(needs.model ? "UltimateSDUpscale" : "UltimateSDUpscaleNoUpscale",
          { ...common, ...extra, ...sampling });
      } else {
        const high = group === "hires";
        const scale = high ? create("ImageScaleBy", { image, upscale_method: "lanczos", scale_by: 2 }) : image;
        const tile = high ? { tile_size: 512, overlap: 64, temporal_size: 64, temporal_overlap: 8 } : {};
        const latent_image = create(high ? "VAEEncodeTiled" : "VAEEncode", { pixels: scale, vae, ...tile });
        const samples = create("KSampler", {
          model: baseModel, positive, negative, latent_image, ...sampling,
          steps: high ? 10 : 20, cfg: high ? 7 : 6, denoise: high ? 0.1 : 0.25,
        });
        result = create(high ? "VAEDecodeTiled" : "VAEDecode", { samples, vae, ...tile });
      }
      const id = current?.id ?? create("RestoreStudioImageStage", { stage: group, on_false: image })[0];
      write(id, "on_true", result);
      write(id, "enabled", true);
      if (!current) replaceFeed(next, image, [id, 0]);
      return id;
    }

    if (key === "dynamic") connectPrompts();
    else if (key === "baseFreeU") connectFreeU(baseSampler);
    else if (key === "freeu") {
      let sampler = IMAGE_STAGES.map(resampler).find(Boolean);
      if (!sampler) {
        const id = addImageStage("hires");
        sampler = read(prompt[id].inputs.on_true).inputs.samples[0];
      }
      connectFreeU(sampler);
    } else if (IMAGE_STAGES.includes(key)) {
      if (!existing?.reuse) addImageStage(key);
    } else unsupported();
    const updated = discover(prompt).find(item => item.id === outputId);
    if (!updated?.boundary || updated.reason) unsupported();
    if (key === "baseFreeU" ? !findBaseFreeU(prompt, updated) :
      !featureStates(prompt, updated, info).some(item => item.key === key && item.enabled)) unsupported();
    return { added, edits, titles };
  }

  return { batchSizeNode, choosePanelTarget, discover, featureStates, FEATURES, findBaseFreeU, generationStages, hasImageStage, makePlan,
    parameterSources, planConnection, reuseDynamicMetadata, sharedInputs, generationIssue, ancestors, activeInputs };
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
      socket.addEventListener("open", () => {
        // This private socket is separate from the ComfyUI frontend's connection.
        // Negotiate tagged previews before submitting the post-processing prompt.
        try {
          socket.send(JSON.stringify({ type: "feature_flags", data: { supports_preview_metadata: true } }));
        } catch { /* Older servers can still supply single-detailer previews. */ }
        finish(true);
      }, { once: true });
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
        if (++failures >= 5) throw new Error(t(350));
      }
      if (history?.[id]) return history[id];
      if (stopped && await stopped()) return null;
      await delay(800);
    }
    throw new Error(t(351));
  }

  class JobProgress {
    constructor(stages) {
      this.stages = stages;
      this.multipleDetailers = stages.filter(stage => stage.group === "detailer").length > 1;
      this.byId = new Map(stages.map(stage => [stage.id, stage]));
      this.completed = new Set();
      this.running = new Set();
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
        const id = String(data.node);
        if (!this.running.has(id)) {
          if (this.current !== null) this.completed.add(this.current);
          this.running.clear();
        }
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
      this.running.clear();
      let running;
      for (const [key, state] of Object.entries(nodes ?? {})) {
        const id = this.byId.has(key) ? key : String(state.display_node_id);
        if (!this.byId.has(id)) continue;
        if (state.state === "finished") this.completed.add(id);
        if (state.state !== "running") continue;
        this.running.add(id);
        // A lazy switch can remain running alongside the sampler. Prefer
        // actual sampling progress for the bar, independently of node order.
        const stage = this.byId.get(id);
        const rank = (state.max > 1 ? 4 : 0) + (stage.sampler || stage.group === "detailer" ? 2 : 0) +
          (id === this.current ? 1 : 0);
        if (!running || rank > running.rank) running = { id, state, rank };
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
const VERSION = "3.21";
const SUPPORTED_WORKFLOW_VERSIONS = Object.freeze(["2.11", "3.11", "3.11.1", "3.12", "3.12.1", "3.12.2", "3.13", "3.14", "3.14.1", "3.14.2", "3.14.3", "3.15", "3.15.1", "3.15.2", "3.15.3", "3.15.4", "3.15.5", "3.15.6", "3.15.7", "3.15.8", "3.15.9", "3.15.10", "3.15.11", VERSION]);
let connecting = false;
const DETAIL_SCALES = [0.25, 0.5, 1];
const RESOLUTION_PRESETS = [
  { ratio: "85:48", width: 1360, height: 768 },
  { ratio: "1:1", width: 1024, height: 1024 },
  { ratio: "4:3", width: 1152, height: 864 },
  { ratio: "3:2", width: 1248, height: 832 },
  { ratio: "16:10", width: 1280, height: 800 },
  { ratio: "16:9", width: 1280, height: 720 },
  { ratio: "21:9", width: 1568, height: 672 },
];
const PREVIEW_LIMIT = 4096;
const PAGE = 20;
const MAX_RESTORE_COUNT = 20_000;
const DEFAULT_RESTORE_COUNT = MAX_RESTORE_COUNT;
const PREFERENCES = "restore-studio-v04";
const HISTORY_KEY = "restore-studio-v04-history";
// Built from languages/buttons.mjs and catalog.json. Keep the UI usable with both modules absent.
const VF_EN = Object.freeze({"100":"The selected output or image changed.","101":"Select an image to view its original.","102":"Original Image","103":"{0} completed · {1} cancelled · {2} failed","104":"{0} not submitted","105":"A run finished before it could stop","106":"The ComfyUI queue controls are unavailable.","107":"Terminal tracking is unavailable. Update the complete Visual Finisher package and restart ComfyUI.","108":"Set Batch Size in the workflow when there is no single editable batch-size node.","109":"{0} / {1} finished","110":"Stopping current run…","111":"Batch finished","112":"Generating on canvas","113":"Generating","114":"Generating · {0} / {1} runs finished","115":"Generation complete · {0} / {1} runs","116":"Generation stopped · {0} / {1} runs returned images","117":"Generation ended · {0} / {1} runs returned images","118":"Unidentified preview skipped. Processing continues.","119":"Could not confirm cancellation. Check the ComfyUI queue and retry.","120":"Resolution changed. Check settings and retry.","121":"Choose a folder in the system dialog…","122":"Folder selection canceled.","123":"Folder selected.","124":"Configured folders","125":"Swapped dimensions are outside the node's allowed sizes.","126":"Choose an example","127":"Check prompt connections","128":"Replace both prompts with this example.","129":"Check the example's positive and negative prompt connections.","130":"Style","131":"Restore the prompts from before the first style choice.","132":"Select a checkpoint","133":"Canvas seed mode: {0}. Enter a seed to fix it.","134":"Required nodes","135":"Use ComfyUI Manager to install missing nodes or install the pack in ComfyUI/custom_nodes/. Restart ComfyUI and reopen the workflow.","136":"Install the detector at {0}","137":"Restart ComfyUI and reopen the workflow.","138":"Upscale model","139":"Could not connect {0}","140":"This model is shared. Change it on the canvas.","141":"Applied to the canvas. Undo with Ctrl+Z.","142":"FreeU V2 · Post-Processing","143":"Dynamic Prompts · Direct connection","144":"Negative","145":"Positive","146":"Dynamic Prompts","147":"optional","148":"Select an installed model","149":"Check to connect","150":"Not in use","151":"Check to control the existing node","152":"Check to connect with Hires fix","153":"Not connected","154":"In use","155":"Controlled by the graph","156":"Choose an image output and check a feature to connect it to the decoded image.","157":"Current stage","158":"Use the ComfyUI queue to cancel this job.","159":"Cancel this ComfyUI post-processing job.","160":"Run the enabled post-processing stages on the selected image.","161":"Stopping post-processing…","162":"Checking the job status in ComfyUI…","163":"ComfyUI could not stop this job. Check its queue.","164":"ComfyUI restarted before the result could be opened.","165":"Preparing post-processing…","166":"The workflow or image changed.","167":"Not submitted.","168":"ComfyUI did not return a job ID.","169":"Post-processing queued","170":"Queued · live connection unavailable","171":"Post-processing did not return an image.","172":"Post-processing stopped.","173":"Result ready in Visual Finisher · could not update the output node: {0}","174":"Post-processing complete · could not save the history for the next launch.","175":"Post-processing complete · saved to {0}","176":"Post-processing complete · temporary result","177":"Could not read the full image.","178":"Image saved","179":"Image sent to browser downloads","180":"Clipboard is unavailable.","181":"Image copied","182":"Connect an editable latent size node.","183":"Connect one base sampler with an editable input.","184":"Connect a Hires fix sampler with an editable input.","185":"Checkpoint","186":"Connect one checkpoint loader to the base model path.","187":"Width","188":"Height","189":"Aspect ratio","190":"Custom","191":"Resolution","192":"Steps","193":"Connect a base sampler or an editable steps input.","194":"Seed","195":"Connect a base sampler with seed control.","196":"Random Seed","197":"Scale","198":"Connect an Image Scale By node to Hires fix.","199":"Hires Steps","200":"Denoise","201":"Generation Settings","202":"Base Generation","203":"Output Node","204":"Load the images shown in the selected ComfyUI output node.","205":"Batch Count","206":"Batch Size","207":"↑ Zoom in · ↓ Zoom out","208":"Selected image","209":"Full-image live preview","210":"Live Preview","211":"ADetailer preview","212":"Drag to move the ADetailer preview.","213":"Drag to resize the preview.","214":"Scroll to zoom","215":"Double-click to enlarge","216":"The selected image is unavailable.","217":"Restore progress","218":"Restore","219":"Overall progress","220":"Stage progress","221":"Overall","222":"Previous page","223":"Next page","224":"First page","225":"Last page","226":"Gallery page","227":"View the previous result or the original.","228":"View the next result.","229":"Compare before and after","230":"Thumbnail gallery","231":"Source Folder Settings","232":"Include Subfolders","233":"FreeU V2 · Base Generation","234":"Preview Stages","235":"ADetailer Window Size","236":"Drag the bottom-right corner of the preview window to resize it.","237":"Set ADetailer processing resolution in the Detailer node.","238":"Result Storage","239":"Resume history after restart","240":"Load the generated images shown in the ComfyUI output node for post-processing.","241":"Post-Processing","242":"Toggle detail controls","243":"Turn off history resume","244":"Turning this off deletes the saved history used after restart. This session's results and image files remain available. Continue?","245":"Stop only the current batch, including its queued runs","246":"Restore saved images to the output node","247":"Previous restored page","248":"Next restored page","249":"Run post-processing on the selected image","250":"View the original image","251":"Stop Current","252":"Stop only the current run","253":"Stop Entire Batch","254":"Open Visual Finisher","255":"Check the selected detailer path on the canvas.","256":"Apply or cancel pending edits first.","257":"Eight detailers ready. Undo with Ctrl+Z.","258":"Canvas changed. Cancel and reload this slot.","259":"Invalid setting","260":"Applied to detailer {0}","261":"{0}: no correction mask","262":"Enable ADetailer in Post-Processing to connect eight slots. Custom paths stay editable on the canvas.","263":"Check the nodes on the canvas.","264":"Master off","265":"Blank inherits original","266":"Linked input · edit on canvas","267":"Sampler and seed","268":"Detection and mask","269":"Advanced","270":"Normal","271":"Caution","272":"Warning","273":"Danger","274":"Unknown","275":"px","276":"Unavailable","277":"Input → estimate","278":"Pixels / batch","279":"VRAM free / total","280":"Check the output path.","281":"Post-processing","282":"Generation","283":"GPU memory","284":"Batch","285":"Free / total","286":"An estimate only. Running out of memory may stop ComfyUI.","287":"guide size","288":"max size","289":"guide size for","290":"steps","291":"cfg","292":"denoise","293":"cycle","294":"seed","295":"Sampler","296":"Scheduler","297":"force inpaint","298":"feather","299":"noise mask","300":"bbox threshold","301":"bbox dilation","302":"bbox crop factor","303":"drop size","304":"sam detection hint","305":"sam dilation","306":"sam threshold","307":"sam bbox expansion","308":"sam mask hint threshold","309":"sam mask hint use negative","310":"inpaint model","311":"noise mask feather","312":"tiled encode","313":"tiled decode","314":"wildcard","315":"positive text","316":"negative text","317":"model name","318":"enabled","319":"control after generate","320":"Photorealistic","321":"Cinematic","322":"Fashion Editorial","323":"Epic Fantasy","324":"Cyberpunk","325":"Anime","326":"Digital Art","327":"Oil Painting","328":"Watercolor","329":"3D Render","330":"Basic language","331":"Additional language","332":"Notice","333":"ComfyUI reported an error without details.","334":"Error","335":"Language unavailable. Showing English.","336":"Could not save the language setting.","337":"Could not change the ComfyUI language.","338":"Circular workflow connection.","339":"A connected node is missing from the active workflow.","340":"Dynamic Prompts requires a fixed numeric seed and a supported Random Generator.","341":"Connect a single Visual Finisher · Base Image to the selected output.","342":"Select a full image before applying post-processing.","343":"The marked image anchor has an invalid output.","344":"A stage switch must have a fixed on/off value.","345":"{0}: connect the active path.","346":"{0}: connect the bypass path.","347":"Enable a connected image post-processing stage first.","348":"The selected image path would rerun base generation.","349":"No supported image processing stage is connected to the selected output.","350":"Lost contact with ComfyUI. Check its queue before retrying.","351":"Result wait expired. The submitted job may still be in the ComfyUI queue.","352":"Incomplete restore response","353":"Unconfirmed queue request","354":"Stop request rejected","355":"Missing queue","356":"Stop not confirmed","357":"Could not copy image.","358":"Loading image","359":"Sampling","360":"Decoding","361":"Saving result","362":"The results folder is missing. Create it again in Visual Finisher.","363":"A folder chooser is already open on the ComfyUI computer.","364":"Choose a folder.","365":"Choose a results folder outside the ComfyUI temporary directory.","366":"Invalid relative path","367":"Path must stay inside the selected folder","368":"Symbolic links are not followed","369":"Enter a folder name inside the ComfyUI output directory.","370":"Select the results folder again in Visual Finisher.","371":"Enter a valid folder name inside the ComfyUI output directory.","372":"Choose a dedicated folder outside the ComfyUI temporary directory.","373":"Invalid image reference","374":"Unknown image folder","375":"Invalid filename","376":"Image is missing or unsupported","377":"Image folder does not exist","378":"Expected JSON image references.","379":"Choose up to 20 Visual Finisher images.","380":"Unknown folder type.","381":"Enter a folder name.","382":"Invalid history batch","383":"Count must be between 1 and 20,000","384":"Fixed","385":"Randomize","386":"Increment","387":"Decrement","388":"Edit Prompts","389":"Cancel","390":"Apply","391":"Positive","392":"Negative","393":"Standard","394":"Dynamic","395":"Standard + dynamic","396":"The canvas changed. Copy your edits, then cancel and reopen the editor.","397":"Apply or cancel your prompt edits first.","398":"Prompts applied.","399":"Check the positive and negative prompt connections on the canvas.","400":"Unsaved changes","401":"Load file","402":"Save file","403":"Draft saved","404":"Not saved. Save to a file.","405":"Select a Visual Finisher prompt file (.json).","406":"Replace both edited prompts with the contents of this file?","407":"User folder","408":"Default folder","409":"Change folder","410":"Refresh","411":"New file","412":"Save as","413":"Import CSV / JSON","414":"＋ Add style","415":"Rename","416":"Delete","417":"Use style","418":"Save","419":"Style files","420":"Style file","421":"My Styles","422":"Examples","423":"The default folder is {0}.","424":"Current folder","425":"File name","426":"Style name","427":"Search styles","428":"Replace the prompts in “{0}” with the edited pair?","429":"Delete the style “{0}”?","430":"Saved · {0}","431":"Choose a style","432":"Folder or file unavailable. Check the location.","433":"The file or folder changed. Refresh before trying again.","434":"Enter a valid name without a path.","435":"This name is already in use. Choose another name.","436":"Check the file format (UTF-8 CSV or Visual Finisher JSON, up to 32 MB).","437":"Open ComfyUI on the computer where it runs to manage styles.","438":"Save both prompts","439":"CSV files are read-only. Save a JSON copy to edit.","440":"Create or select a style file first.","441":"Could not access the folder or save the file. Check permissions.","442":"Style collection","443":"Update style","444":"Delete the file “{0}” and all its styles? This cannot be undone.","445":"User Manual","446":"Memo","447":"Replace the current memo with the contents of this file?","448":"Choose a UTF-8 text file (.txt) up to 32 MB.","449":"This support feature could not start. Try reopening it.","450":"Open ComfyUI on the computer where it runs to manage memo files.","451":"Delete the file “{0}”? This cannot be undone.","452":"Write or edit a memo","453":"Supercar 00 - Original","454":"Supercar 01 - Photorealistic","455":"Supercar 02 - Cinematic","456":"Supercar 03 - Fashion Editorial","457":"Supercar 04 - Epic Fantasy","458":"Supercar 05 - Cyberpunk","459":"Supercar 06 - Anime","460":"Supercar 07 - Digital Art","461":"Supercar 08 - Oil Painting","462":"Supercar 09 - Watercolor","463":"Supercar 10 - 3D Render","464":"Supercar 01 - 3D Render","465":"Supercar 02 - Watercolor","466":"Supercar 03 - Oil Painting","467":"Supercar 04 - Anime","468":"Auto Hires","469":"Custom","470":"Apply Hires fix once along with the other enabled stages. Your settings stay unchanged.","471":"Check the Hires fix connection and model for this output.","001":"Generate Images","002":"■ Stop Generation","003":"Save as…","004":"■ Stop Current","005":"Stopping…","006":"Stopping generation…","007":"■ Stop Entire Batch","008":"Stopping batch…","009":"Run Post-Processing","010":"Cancel Post-Processing","011":"Image Gallery","012":"Latest Batch","013":"Result Images","014":"Load Generated Images","015":"Restore Images","016":"Use Default Folder","017":"Choose Results Folder…","018":"Use Temporary Folder","019":"Choose Source Folder…","020":"Revert","021":"Swap width and height","022":"Turn Off Graph Switches","023":"Restore Selection","024":"Apply previous setting · On","025":"Apply previous setting · Off","026":"Detailer","027":"Set up eight slots","028":"Add 5–8","029":"Defaults","030":"Cancel","031":"Apply","032":"View Larger","033":"Back to ComfyUI Canvas","034":"Fit to Window","035":"Before","036":"After","037":"Previous image","038":"Next image","039":"Page Up","040":"Page Down","041":"Home","042":"End","043":"Close Visual Finisher","044":"Back to Visual Finisher","045":"Close","046":"Save as…","047":"Copy image","048":"View at 1:1","049":"Image information","050":"Close","051":"No","052":"Yes","053":"Generate","054":"Post-process","055":"Return to settings","056":"Continue","057":"Connect an image to output #{0} or select a different output.","058":"Choose an available model","059":"Cannot identify a unique connection. Check the output, base sampler and stage inputs.","060":"This node feeds other outputs. Give the selected output its own branch first.","061":"Already connected. Use the existing switch.","062":"Prompt Stage · Positive","063":"Prompt Stage · Negative","064":"Double-click to view larger","065":"Images to Restore","066":"Finish Selected Image","067":"Select an image to post-process first.","068":"Small 25%","069":"Medium 50%","070":"Large 100%","071":"Could not delete the saved history.","072":"Enter a whole number from 1 to {0}.","073":"No post-processing connection","074":"No image output","075":"The completed batch will appear here.","076":"Restore saved images or load generated images.","077":"Custom size","078":"Preview limit: {0} px in your ComfyUI settings.","079":"Up to {0} px, depending on ComfyUI’s preview settings.","080":"Optional","081":"Original","082":"Result {0} / {1}","083":"Open a workflow first.","084":"The workflow changed.","085":"Connect Visual Finisher · Base Image to a post-processing path ending in Save Image or Preview Image.","086":"Add a connected Save Image or Preview Image node.","087":"Select one Save Image or Preview Image node.","088":"The selected output needs a Base Image connection and a post-processing stage.","089":"The output node is unavailable.","090":"Restore or generate an image first.","091":"Click an image in the output node first.","092":"No more pages.","093":"The workflow or output node changed.","094":"No saved images were found. Check the folder.","095":"Searching folder…","096":"Restore failed. Try again.","097":"{0} images restored","098":"Use Restore on this output node first.","099":"Page {0} / {1} · {2} restored images"});
const VF_CATALOG = {"basic":[["en","English"],["ko","한국어"],["ja","日本語"],["zh","简体中文"],["zh-TW","繁體中文"],["fr","Français"],["es","Español"],["ru","Русский"],["pt-BR","Português (Brasil)"],["tr","Türkçe"],["it","Italiano"]],"extra":[["uk","Українська"]]};
const VF_SEED_MODES=Object.freeze({fixed:384,randomize:385,increment:386,decrement:387});
const VF_STYLES = {"Photorealistic":320,"Cinematic":321,"Fashion Editorial":322,"Epic Fantasy":323,"Cyberpunk":324,"Anime":325,"Digital Art":326,"Oil Painting":327,"Watercolor":328,"3D Render":329,"Supercar 00 - Original":453,"Supercar 01 - Photorealistic":454,"Supercar 02 - Cinematic":455,"Supercar 03 - Fashion Editorial":456,"Supercar 04 - Epic Fantasy":457,"Supercar 05 - Cyberpunk":458,"Supercar 06 - Anime":459,"Supercar 07 - Digital Art":460,"Supercar 08 - Oil Painting":461,"Supercar 09 - Watercolor":462,"Supercar 10 - 3D Render":463,"Supercar 01 - 3D Render":464,"Supercar 02 - Watercolor":465,"Supercar 03 - Oil Painting":466,"Supercar 04 - Anime":467};
let vfLocale = 'en', vfPort, vfController, vfPending, vfRetry, vfAlertTimer;
const vfBindings = new WeakMap();
const vfStatusArgs = new Map();
function t(number, ...args) {
  const key = String(number).padStart(3,'0');
  const pattern = vfPort?.text(key) ?? VF_EN[key] ?? '';
  if (!args.length) return pattern;
  const text = pattern.replace(/\{(\d+)\}/g, (_, index) => String(args[index]));
  if (vfStatusArgs.size >= 32) vfStatusArgs.delete(vfStatusArgs.keys().next().value);
  vfStatusArgs.set(text,[number,...args]);
  return text;
}
function vl(vfId) { return { vfId, toString() { return t(vfId); } }; }
const VF_OWNERS = Object.freeze({"002":"001","004":"001","005":"001","006":"001","008":"007","010":"009","023":"022","025":"024","033":"032","044":"043"});
function vfMark(node, id) {
  const key=String(id).padStart(3,'0');
  node.dataset.vfId=VF_OWNERS[key]??key;
  node.dataset.vfLabelId=key;
}
function vfBind(node, key, id) {
  if (id<=56 || (id>=388 && id<=390) || id===401 || id===402 || (id>=407 && id<=419) || id===443 || [445,446,468,469].includes(id)) vfMark(node,id);
  if (!vfBindings.has(node)) vfBindings.set(node, new Map());
  vfBindings.get(node).set(key, id);
  node.dataset.vfI18n = String(id);
}
function vfRefreshLabels(root) {
  for (const node of root.querySelectorAll('[data-vf-i18n]')) {
    for (const [key,id] of vfBindings.get(node) || []) {
      if (key==='text') node.textContent=t(id);
      else if (key in node && key!=='role') node[key]=t(id);
      else node.setAttribute(key,t(id));
    }
  }
}
function vfSelection(locale) {
  if (!ui?.vfSelectors) return;
  for (const [group, selector] of Object.entries(ui.vfSelectors)) {
    const name = VF_CATALOG[group].find(row=>row[0]===locale)?.[1];
    selector.firstChild.textContent = name || t(group==='basic'?330:331);
    selector.value = '';
    selector.dataset.active = name ? 'yes' : 'no';
  }
}
function vfCommit(locale, port, requested = locale) {
  vfLocale = locale;
  vfPort = port;
  vfStatusArgs.clear();
  expandLabel = t(32);
  expandHint = t(64);
  restoreCountLabel = t(65);
  selectionFinishLabel = t(66);
  selectImageHint = t(67);
  generateLabel = t(1);
  detailSizeLabels = [t(68), t(69), t(70)];
  stopBatchLabel = t(7);
  stopBatchHint = t(245);
  riskTitles=[t(270),t(271),t(272),t(273)];
  if (!ui?.vfSelectors) return;
  dialog.lang=locale;
  vfRefreshLabels(dialog);
  try { ui.support?.language(); } catch (error) { console.warn("Visual Finisher support",error); }
  updatePaths();
  if(ui.shelfUI?.manager.open) renderLibrary();
  vfSelection(requested);
  ui.vfThanks.hidden = locale!=='uk';
  ui.features.dataset.signature = ui.previewOptions.dataset.signature = ui.risk.dataset.render = '';
  vfMark(ui.inspect,inspect?33:32);
  vfMark(ui.close,inspect?44:43);
  ui.inspect.textContent=inspect?t(33):'⛶ '+expandLabel;
  ui.inspect.title=inspect?t(33):expandHint;
  ui.close.title=inspect?t(44):t(43);
  ui.close.setAttribute('aria-label',ui.close.title);
  ui.stopBatch.title=stopBatchHint;
  ui.stageText.textContent=vfStageName(ui.vfStage);
  if (ui.countText) updateGalleryCount();
  if (ui.target && context?.targets) {
    for (const option of ui.target.options) {
      const target=context.targets.find(item=>item.id===option.value);
      if (target) option.textContent=outputLabel(context.prompt,target);
    }
  }
  if (ui.parameters?.checkpoint) ui.parameters.checkpoint.input.dataset.options='';
  ui.inspect.setAttribute('aria-label',inspect?t(33):expandLabel);
  ui.empty.textContent = gallery === 'generated' ? t(75) : t(76);
  if (ui.vfMessage) {
    ui.status.textContent=t(...ui.vfMessage);
    if (ui.vfWarning?.open) vfWarning(ui.status.textContent,ui.vfMessage[0]);
  }
  if (ui.vfMasks) {
    ui.maskMessage=ui.vfMasks.map(args=>t(...args)).join(' · ');
    if (ui.maskLabel) ui.maskLabel.textContent=ui.maskMessage;
  }
  ui.vfUpdateSlot?.();
  renderControls();
  renderRestoreProgress();
  if (generation) updateGenerationStatus(generation);
}
function vfLanguageLabel() {
  const ns = "http://www.w3.org/2000/svg";
  const globe = document.createElementNS(ns, "svg");
  globe.setAttribute("viewBox", "0 0 24 24");
  globe.setAttribute("aria-hidden", "true");
  const lines = document.createElementNS(ns, "path");
  lines.setAttribute("d", "M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0M2 12h20M12 2a4.5 10 0 1 0 0 20a4.5 10 0 1 0 0-20");
  globe.append(lines);
  const label = element("span", {className:"vf-language-label", lang:"en"}, globe, "Language");
  label.setAttribute("translate", "no");
  return label;
}
function vfPicker(group, id) {
  // The selected caption is a separate, disabled option. Reselecting a locale fires change.
  const select = element('select',{className:'vf-language',title:vl(id),'aria-label':vl(id)},
    element('option',{value:'',hidden:true,disabled:true,text:t(id)}),
    ...VF_CATALOG[group].map(([value,name])=>element('option',{value,text:name,lang:value})));
  on(select,'change',()=>{
    const value=select.value;
    if (!value) return;
    if (vfController) void vfController.choose(value);
    else {
      vfPending=value;
      try { localStorage.setItem('VisualFinisher.Locale',value); } catch {}
      vfSelection(value);
      void vfConnect();
    }
  });
  return select;
}
let vfConnecting=false;
async function vfConnect() {
  if (vfController || vfConnecting) return;
  clearTimeout(vfRetry);
  vfConnecting=true;
  try {
    const url=new URL(api.apiURL(ROUTE+'/i18n/connect.mjs'),location.href);
    if (vfRetry) url.searchParams.set('retry',Date.now());
    const {connectLanguages}=await import(url.href);
    vfController=connectLanguages(app,VF_CATALOG,{
      display:vfCommit, changed:vfSelection,
      notify:id=>showStatus(t(id),true),portOptions:{english:VF_EN}
    });
    if (vfPending) await vfController.choose(vfPending);
    else await vfController.start();
  } catch (error) {
    vfController?.stop();
    vfController=undefined;
    vfCommit('en',null,vfPending||'en');
    if (!vfRetry && dialog?.open) showStatus(t(335),true);
    vfRetry=setTimeout(vfConnect,10000);
  } finally { vfConnecting=false; }
}
// The panel can still run with the entire optional support folder missing.
async function vfStartSupport() {
  const owner=ui;
  if (owner.supportLoading) return;
  owner.supportLoading=true;
  try {
    if (owner.support) return owner.support.layout();
    const url=new URL(api.apiURL(ROUTE+"/support/start.mjs"),location.href);
    url.searchParams.set("v",VERSION);
    const {start}=await import(url.href);
    const support=await start({
      root:dialog, area:owner.status.parentElement, status:owner.status,
      h:element, t, caption:vl, locale:()=>vfLocale, profile:api.user||"default",
      async help(code,signal) {
        const result=await vfPort?.help?.("manual");
        if (signal.aborted || code!==vfLocale) return;
        if (result?.status==="ready")return {lang:code,text:result.text};
        const response=await api.fetchApi(ROUTE+"/i18n/basic/packs/en/help/manual.txt",{signal});
        if(response.ok)return {lang:"en",text:await response.text()};
      },
      async post(data) {
        const response=await api.fetchApi(ROUTE+"/support-memos",{
          method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
        return response.ok?response.json():{problem:response.status===403?450:441};
      },
      error(key,error){
        console.warn("Visual Finisher support",key,error);
        if(key!=="notice" && dialog.open)showStatus(t(449),true);
      }
    });
    if (owner!==ui) {support.dispose();return;}
    owner.support=support;
    if (dialog.open) for (const entry of owner.vfPendingNotices ?? []) vfDisplayNotice(owner,entry);
  } catch (error) {
    console.warn("Visual Finisher support",error);
  } finally {owner.supportLoading=false;owner.vfPendingNotices=[]}
}
// Only display human-readable fields. Never render the prompt, traceback or HTML as markup.
function vfExternalText(value) {
  return typeof value==="string" ? value.trim() : "";
}
function vfErrorText(data) {
  const msg=data?.error ?? data;
  const parts=new Set();
  const add=v=>{const text=vfExternalText(v);if(text)parts.add(text)};
  add(msg?.exception_message);
  add(msg?.message);
  add(msg);
  if (msg!==data) add(data?.message);
  add(msg?.details);
  add(data?.detail);
  for (const item of Object.values(data?.node_errors ?? {})) {
    if (!Array.isArray(item?.errors)) continue;
    for (const error of item.errors) {
      add(error?.message);
      add(error?.details);
    }
  }
  return [...parts].join("\n") || vfExternalText(data?.exception_type);
}
function vfDisplayNotice(owner,entry) {
  // Keep the original text readable in the header if the optional notice module is absent.
  owner.vfLastNotice=entry;
  owner.vfNoticeFallback.hidden=!!entry.text;
  owner.vfRawNotice.textContent=entry.text || "";
  owner.vfCanvas.hidden=false;
  owner.status.hidden=true;
  clearTimeout(vfAlertTimer);
  const hide=()=>{
    if (owner!==ui || owner.vfLastNotice!==entry) return;
    owner.vfCanvas.hidden=true;
    owner.status.hidden=false;
    owner.vfLastNotice=null;
    owner.vfRawNotice.textContent="";
  };
  vfAlertTimer=setTimeout(hide,10000);
  if(owner.support) void owner.support.open("notice",entry).then(ok=>{if(ok)hide()});
}
function vfCanvasNotice(data, failed=false, id=data?.prompt_id) {
  if (!dialog?.open || !ui?.vfCanvas) return;
  const text=failed ? vfErrorText(data) : [data,data?.value,data?.message,data?.detail,data?.text]
    .map(vfExternalText).find(Boolean);
  if (!failed && (!text || data?.type==="execution_interrupted")) return;
  // Comfy can report the same failure over the socket and later in job history.
  // Keep distinct prompt IDs separate, even if they have identical error messages.
  const key=id==null ? "" : String(id);
  if (key) {
    const seen=ui.vfFailedPrompts ??= new Map();
    if (failed) {
      if (seen.has(key) && (seen.get(key) || !text)) return;
      seen.set(key,text);
      if (seen.size>64) seen.delete(seen.keys().next().value);
      if (text && ui.vfPreviousNotice?.key===key && ui.vfPreviousNotice.text===text) return;
    } else {
      if (seen.get(key)===text) return;
      ui.vfPreviousNotice={key,text};
    }
  }
  const entry=text ? {text} : {args:[333]};
  if (!ui.support && ui.supportLoading) (ui.vfPendingNotices ??= []).push(entry);
  vfDisplayNotice(ui,entry);
}
function vfStageName(name) {
  for (let n=358;n<=361;n++) if (VF_EN[n]===name) return t(n);
  return name || t(157);
}
function vfServerError(message) {
  const key=Object.keys(VF_EN).find(k=>Number(k)>=362 && Number(k)<=383 && VF_EN[k]===message);
  return new Error(key?t(key):message);
}
function vfMessageArgs(message) {
  if (!message) return null;
  if (vfStatusArgs.has(message)) return vfStatusArgs.get(message);
  const id=Object.keys(VF_EN).find(key=>t(key)===message);
  return id?[Number(id)]:null;
}
function vfRelatedId(message) {
  if (typeof message!=='string') return null;
  const pieces=message.split(' · ');
  for (const part of pieces) {
    const args=vfMessageArgs(part);
    if (args) return args[0];
  }
  return null;
}
function vfWarning(message, id) {
  if (!dialog?.open || !ui?.vfSelectors) return;
  const modal=ui.vfWarning ||= element('dialog',{className:'vf-warning vf-important',role:'alertdialog','aria-labelledby':'vf-alert-title'});
  if (!modal.parentElement) {
    dialog.append(modal);
    on(modal,'keydown',event=>event.stopPropagation());
    on(modal,'cancel',event=>event.stopPropagation());
  }
  const close=button(vl(45),()=>modal.close(),{autofocus:true,className:'rs-primary'});
  modal.style.setProperty('--vf-level','#ffad57');
  modal.replaceChildren(element('h3',{id:'vf-alert-title',text:t(334)+(id?' · VF-'+String(id).padStart(3,'0'):'')}),
    element('p',{text:message}),close);
  vfCenter(modal);
  if (!modal.open) modal.showModal();
  close.focus();
}
function vfCenter(modal) {
  if (!dialog?.open) { modal.style.left=modal.style.top='50%'; return; }
  const rect=ui.stageFrame.getBoundingClientRect();
  const margin=0.5*Math.min(430,innerWidth*.92)+4;
  modal.style.left=Math.max(margin,Math.min(innerWidth-margin,rect.left+rect.width/2))+'px';
  modal.style.top=rect.top+rect.height/2+'px';
}
let expandLabel = t(32);
let expandHint = t(64);
const estimatedMouseCursorHeight = 32;
const pointerHintGap = 3;
let restoreCountLabel = t(65);
const selectionFinishCommand = "FOR.RestoreStudio.FinishSelectedImage";
let selectionFinishLabel = t(66);
let selectImageHint = t(67);
let generateLabel = t(1);
let detailSizeLabels = [t(68), t(69), t(70)];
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
let canvasActivity = null;
let canvasLookup = null;
let restoring = null;
let restoreReport = null;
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
let pixelView = false;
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
    showStatus(t(71), true);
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
    if (latest && !generation && !resultSource && !displayedFile()) {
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
      ui?.vfFailedPrompts?.clear();
      if(ui) ui.vfPreviousNotice=null;
      canvasActivity = canvasLookup = null;
      captureBatch?.finish(false);
      nativeBatches.clear();
      if (generation?.canvas) generation = null;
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
  for(const box of [ui.shelfUI?.entry,ui.shelfUI?.manager,ui.shelfUI?.fixed])if(box?.open)box.close();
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
  for (const [key, source] of Object.entries(props)) {
    const value=source?.vfId ? String(source) : source;
    if (source?.vfId) vfBind(node,key,source.vfId);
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
    title: vl(65), "aria-label": vl(65) });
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
  const limit = MAX_RESTORE_COUNT.toLocaleString(vfLocale);
  throw new Error(t(72, limit));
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

// Only the cache marker may contain Python's non-JSON numeric NaN. Consume
// complete string tokens so quoted prompt text and escaped quotes stay intact.
function parseGenerationJson(text) {
  try { return JSON.parse(text); }
  catch (error) {
    if (typeof text !== "string" || !text.includes("NaN")) throw error;
    const repaired = text.replace(/"is_changed"\s*:\s*(?:NaN\b|\[\s*NaN(?:\s*,\s*NaN)*\s*\])|"(?:[^"\\]|\\.)*"/g,
      token => token.startsWith('"is_changed"') ? token.replace(/NaN/g, "null") : token);
    return JSON.parse(repaired);
  }
}

function metadataText(key, value) {
  // png_text appends underscores when an earlier pass already used this key.
  if (key !== "prompt" && !/^restore_studio_prompt_*$/.test(key)) return value;
  if (typeof value !== "string" || !value.includes("NaN")) return value;
  try { JSON.parse(value); return value; } catch { /* Display a parsed copy when possible. */ }
  try { return JSON.stringify(parseGenerationJson(value), null, 2); } catch { return value; }
}

async function request(path, options) {
  const response = await api.fetchApi(path, options);
  if (!response.ok) {
    const text = await response.text();
    if (!path.startsWith(ROUTE+"/")) {
      let message;
      try { message=vfErrorText(JSON.parse(text)); }
      catch { message=text.trim(); }
      throw Object.assign(new Error(message || response.statusText || "HTTP "+response.status),{canvas:true});
    }
    try {
      const value = JSON.parse(text);
      const message = value.error?.message || value.error || response.statusText;
      const detail = Object.values(value.node_errors || {}).flatMap(item => item.errors || [])
        .map(item => item.details || item.message).filter(Boolean).join(" · ");
      if (!detail) throw vfServerError(message);
      throw new Error([message,detail].filter(Boolean).join(" · "));
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      throw new Error(text || response.statusText || String(response.status));
    }
  }
  if ((path === "/queue" || path.startsWith("/history/")) && typeof response.text === "function") {
    return parseGenerationJson(await response.text());
  }
  return response.json();
}

function imageUrl(file, thumb = false) {
  return api.apiURL(ROUTE + "/image?" + new URLSearchParams({
    type: file.type, root: file.root || "", subfolder: file.subfolder || "", filename: file.filename, thumb: thumb ? "1" : "0",
  }));
}

function showStatus(message, error = false, allowNotice = true) {
  if (!dialog?.open) {
    if (!allowNotice && !error) return;
    const toast = app.extensionManager?.toast;
    if (toast?.add) toast.add({ severity: error ? "error" : "info", summary: "Visual Finisher", detail: message, life: 4500 });
    else if (error) window.alert(message);
    return;
  }
  ui.vfMessage=vfMessageArgs(message);
  if (error) vfWarning(message,ui.vfMessage?.[0] || vfRelatedId(message));
  ui.status.classList?.remove("vfs-in-log");
  ui.status.textContent = message;
  if (allowNotice && !error && message && !job && !generation && ui.support) {
    try { ui.support.report({text:message,args:ui.vfMessage}); } catch (e) {console.warn("Visual Finisher support",e)}
  }
  ui.status.dataset.error = error ? "true" : "false";
  clearTimeout(toastTimer);
  if (!error && !job) {
    const shown = ui.vfMessage;
    toastTimer = setTimeout(() => {
      if (!job && (shown ? ui.vfMessage===shown : ui.status.textContent===message)) { ui.status.textContent = ""; ui.vfMessage=null; }
    }, 8000);
  }
}

const vfReportedSubmissions=new WeakSet();
function showError(error) {
  if (vfReportedSubmissions.has(error)) return;
  if (error?.canvas && dialog?.open) return vfCanvasNotice(error,true,error.prompt_id);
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

function outputLabel(prompt, { id, label, boundary }) {
  const node = prompt[id];
  const prefix = node?.inputs?.filename_prefix;
  const name = typeof prefix === "string" && prefix.trim() && prefix !== label ? " · " + prefix.trim() : "";
  return `#${id} · ${label}${name}` + (boundary ? "" : " · " + t(73));
}

async function refreshWorkflow(preferred = context) {
  if (connecting) return;
  if (refreshPending) { refreshAgain = true; return; }
  refreshPending = true;
  try {
    const current = graph();
    const workflow = workflowKey();
    const snapshot = await app.graphToPrompt(current);
    if (current !== graph() || workflow !== workflowKey() || connecting) {
      refreshAgain = !connecting;
      return;
    }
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
    context = { graph: current, target, targets, prompt, workflow: snapshot.workflow, workflowKey: workflow,
      baseFreeUId: findBaseFreeU(prompt, target), batchSizeId: batchSizeNode(prompt, target),
      parameterSources: parameterSources(prompt, target) };
    const labels = targets.map(target => ({ value: target.id, text: outputLabel(prompt, target) }));
    const options = JSON.stringify(labels);
    if (options !== ui.target.dataset.options) {
      ui.target.replaceChildren(...labels.map(option => element("option", option)));
      if (!targets.length) ui.target.append(element("option", { value: "", text: vl(74) }));
      ui.target.dataset.options = options;
    }
    ui.target.hidden = targets.length < 2;
    ui.target.value = target?.id ?? "";
    if (previousWorkflow && previousWorkflow !== workflow && gallery !== "restored" && !job) {
      changeGallery("restored");
    }
    if (!sameGraph || oldTarget !== target?.id) {
      if (generation?.canvas && (!activeGenerationOutput(generation.output) || generation.output.id !== target?.id)) {
        generation = null;
        clearPreview();
        renderProgress(null);
        showStatus("");
      }
      if (generation) clearPreview();
      ui.features.dataset.signature = "";
      renderGallery();
      if (generation?.canvas) changeGallery("generated", 0);
      else void followCanvas();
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
    ui.empty.textContent = gallery === "generated" ? t(75) :
      t(76);
    ui.empty.hidden = false;
    renderRisk();
    return;
  }
  const next = imageUrl(file);
  if (ui.image.getAttribute("src") !== next) {
    hideImageHint();
    ui.riskMode="post";
    ui.image.src = next;
  }
  ui.image.hidden = false;
  ui.empty.hidden = true;
  if (ui.risk) renderRisk();
}

function displayedFile() {
  if (reconnecting && gallery === "results") return undefined;
  return gallery === "results" && originalVisible ? resultSource : outputList()[index];
}

function resetZoom() {
  clearTimeout(inspectClickTimer);
  drag = null;
  zoom = 1;
  pixelView = false;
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
  ui.pointerHint.style.left = `${x - frame.left}px`;
  ui.pointerHint.style.top = `${y - frame.top}px`;
  ui.pointerHint.classList.toggle("rs-hint-visible", inside);
}

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

// Use the same uncropped rectangle for a preview bitmap and the decoded file.
// Keep the image element itself tight to the picture for pointer and overlay math.
function fitBounds(frame, w, h) {
  if (!(frame.width > 0 && frame.height > 0 && w > 0 && h > 0)) return null;
  const scale = Math.min(frame.width / w, frame.height / h);
  const width = w * scale, height = h * scale;
  return { width, height, left: frame.left + (frame.width - width) / 2,
    top: frame.top + (frame.height - height) / 2 };
}

function layoutStageImage() {
  const img = ui.image;
  const bounds = !img.hidden && fitBounds(ui.stageFrame.getBoundingClientRect(),
    img.naturalWidth, img.naturalHeight);
  if (bounds) {
    img.style.width = bounds.width + "px";
    img.style.height = bounds.height + "px";
    if (pixelView) {
      zoom = img.naturalWidth / bounds.width;
      applyZoom();
    }
  }
  positionPreview();
}

function previewGeometry() {
  const frame = ui.stageFrame.getBoundingClientRect();
  const image = ui.image.getBoundingClientRect();
  if (!frame.width || !frame.height) return null;
  if (generation && gallery === "generated" && !ui.preview.hidden) {
    return { frame, image: fitBounds(frame, ui.previewCanvas.width, ui.previewCanvas.height) ?? frame };
  }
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
  if (!ui.preview.hidden) {
    const full = generation && gallery === "generated";
    // An inset border would shrink the full preview relative to the finished image.
    ui.preview.style.borderWidth = full ? "0" : "";
    if (full) placePreview(ui.preview, 0, 0, frame.width, frame.height);
    else placePreview(ui.preview, left, top, image.width * 0.2, image.height * 0.2);
  }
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
  ui.detailPreview.hidden = !detailEnabled || !preferences.live || inspect || (!job && gallery === "results") ||
    Boolean(generation && gallery === "generated" && ui.detailCanvas.hidden);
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
  if (ui.detailName) ui.detailName.textContent = "ADetailer";
  renderDetailWindow();
}

function drawPreview(detail) {
  if (detail && ui.detailName) {
    const id = job?.progress.stage?.id ?? generation?.active?.progress.stage?.id;
    const number = ui.slotNumbers?.get(String(id));
    ui.detailName.textContent = number ? "ADetailer · " + number : "ADetailer";
  }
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
  ui.detailScale.setAttribute("aria-valuetext", custom ? t(77) : detailSizeLabels[preset]);
  ui.detailScale.dataset.custom = String(custom);
  ui.detailSizeState.textContent = custom ? t(77) : "";
  ui.detailControls.hidden = !detailEnabled;
  ui.previewNotice.hidden = !preferences.live;
  const max = previewCapabilities?.max_size;
  ui.previewNotice.textContent = max > 0 && max < PREVIEW_LIMIT ? t(78, max) : t(79, PREVIEW_LIMIT);
  if (previewCapabilities?.taesdxl === false) {
    ui.previewNotice.textContent += " " + t(80) + " · taesdxl_decoder.pth · ComfyUI/models/vae_approx/";
  }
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

function updateGalleryCount(list=outputList()) {
  ui.countText.textContent = gallery === "results" && list.length
    ? originalVisible ? t(81) : t(82, index + 1, list.length)
    : list.length ? `${index + 1} / ${list.length}` : "0";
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
  updateGalleryCount(list);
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
  if (generation && gallery !== next) clearPreview();
  gallery = next;
  if (outputList().length) selectIndex(selection);
  else {
    originalVisible = false;
    index = 0;
    resetZoom();
    renderGallery();
  }
  if (next === "generated" && generation) replayCanvasFrames(generation);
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
  if (!workflowGraph) throw new Error(t(83));
  const snapshot = await app.graphToPrompt(workflowGraph);
  if (workflowGraph !== graph() || workflow !== workflowKey()) {
    throw new Error(t(84));
  }
  const targets = discover(snapshot.output || {});
  const selectedIds = selection ?? canvasSelectionIds(workflowGraph);
  const selected = targets.filter(target => selectedIds.has(target.id));
  const candidates = selected.length ? selected : requireBoundary ? targets.filter(target => hasImageStage(snapshot.output, target)) : targets;
  if (!candidates.length) {
    throw new Error(requireBoundary ?
      t(85) :
      t(86));
  }
  if (candidates.length !== 1) {
    throw new Error(t(87));
  }
  const [target] = candidates;
  if (requireBoundary && !hasImageStage(snapshot.output, target)) {
    throw new Error(t(88));
  }
  const node = outputNode(workflowGraph, target.id);
  if (node?.graph !== workflowGraph) throw new Error(t(89));
  return { workflowGraph, target, node, snapshot };
}

function canvasImage({ workflowGraph, target, node }, allowUnselected = false) {
  const files = app.nodeOutputs?.[target.id]?.images ?? [];
  if (!files.length) throw new Error(t(90));
  const file = canvasImageFile(node, files);
  if (!file?.filename) {
    if (allowUnselected) return null;
    throw new Error(t(91));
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
  if (!node || !files.length) return;
  if (files.length === 1) return files[0];
  const file = files[node.imageIndex];
  if (!file?.filename) return;

  // Nodes 2.0 can keep imageIndex after Grid/Escape, or while a new image loads.
  // Check the output's own preview without modifying ComfyUI's selection.
  const preview = document.querySelector(`.lg-node[data-node-id="${CSS.escape(String(node.id))}"] .image-preview`);
  if (!preview) {
    const modern = globalThis.LiteGraph?.vueNodesMode || app.extensionManager?.setting?.get?.("Comfy.VueNodes.Enabled");
    return modern ? undefined : file;
  }
  if (preview.querySelector('[data-testid="image-grid"]')) return;
  const img = preview.querySelector('img[data-testid="main-image"]');
  if (!img?.complete || !img.naturalWidth || !img.getClientRects().length ||
      (img.currentSrc && img.currentSrc !== img.src)) return;
  // A downscaled display copy can use a blob URL. Its full source identifies the file.
  const src = img.dataset.fullSrc || img.dataset.fileUrl || img.currentSrc || img.src;
  let params;
  try { params = new URL(src, location.href).searchParams; } catch { return; }
  if (params.get("filename") !== file.filename || (params.get("type") || "output") !== file.type ||
      (params.get("subfolder") || "") !== (file.subfolder || "")) return;
  return file;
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
    showStatus(t(92));
    return false;
  }
  const previews = session.previews.get(pageNumber) ?? await canvasPreviews(references);
  if (workflowGraph !== graph() || session.workflow !== workflowKey() ||
      outputNode(workflowGraph, target.id) !== output.node || output.node?.graph !== workflowGraph) {
    throw new Error(t(93));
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
  return t(94);
}

async function readRestoreImages(params, receive) {
  const response = await api.fetchApi(ROUTE + "/images?" + new URLSearchParams({ ...params, progress: "1" }));
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    if (error.code === "restore_folder") return;
    throw vfServerError(error.error || response.statusText);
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
    if (!complete || buffer.trim()) throw new Error(t(352));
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
  ui.restoreText.textContent = percent === null ? t(95) :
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
  showStatus(t(95));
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
      throw new Error(t(96));
    }
    if (!session.files.length) throw new Error(missingRestoreImages());
    if (workflowGraph !== graph() || workflow !== workflowKey()) {
      throw new Error(t(84));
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
        throw new Error(t(84));
      }
      library = session.files;
      changeGallery("restored", 0);
    }
    session.phase = "complete";
    showStatus(t(97, session.files.length.toLocaleString()));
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
  if (!session) throw new Error(t(98));
  if (!await displayCanvasPage(output, session, session.page + direction)) return;
  const pages = Math.ceil(session.files.length / PAGE);
  showStatus(t(99, session.page + 1, pages, session.files.length));
}

async function finishOnCanvas(selectedNode) {
  const selectedFile = selectedNode && canvasImageFile(selectedNode);
  const output = await canvasTarget(true);
  if (selectedNode && (output.node !== selectedNode || selectedCanvasOutput() !== selectedNode ||
      fileKey(canvasImageFile(selectedNode)) !== fileKey(selectedFile))) {
    throw new Error(t(100));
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
      showStatus(t(101));
    }
    return;
  }
  const { original } = selection;
  const caption = vl(102);
  const viewer = element("dialog", { className: "vf-original-view", "aria-label": caption });
  const image = element("img", { alt: caption, src: imageUrl(original) });
  viewer.append(element("header", {}, element("strong", { text: caption }),
    button(vl(45), () => viewer.close())), image);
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
  if (generation?.canvas && generation.active) return [];
  return latestBatch && context?.target?.id === latestBatch.output.id && activeGenerationOutput(latestBatch.output) ? latestBatch.files : [];
}

// The native queue returns a distinct prompt ID for each iteration. Keep only IDs
// accepted inside the same queue request, never a range inferred from /queue.
const nativeBatches = new Map();
let captureBatch = null;
let refreshStopButtons = () => {};

function ownsBatch(group) {
  return group.graph === graph() && group.workflow === workflowKey() && group.client === api.clientId;
}

function countOutcome(group, success, cancelled) {
  group.settled++;
  if (success) group.completed++;
  else if (cancelled) group.cancelled = (group.cancelled ?? 0) + 1;
  else group.failed = (group.failed ?? 0) + 1;
}

function historyOutcome(entry, noticeId) {
  const messages = entry?.status?.messages ?? [];
  if (messages.some(([kind]) => kind === "execution_interrupted")) return "cancelled";
  const failure = messages.find(([kind]) => kind === "execution_error");
  if (failure) {
    if (noticeId != null) vfCanvasNotice(failure[1],true,noticeId);
    return "failed";
  }
  return entry?.status?.status_str === "success" ? "complete" : "failed";
}

function forgetNativeJob(id, success = false, redraw = true, cancelled = false) {
  const group = nativeBatches.get(id);
  if (!group) return;
  nativeBatches.delete(id);
  group.pending.delete(id);
  if (group.current === id) group.current = null;
  if (success && (group.cancelling || group.stoppingId === id)) group.lateStop = true;
  if (group.stoppingId === id) group.stoppingId = null;
  if (!success && !cancelled && ui?.vfFailedPrompts?.has(String(id))) group.vfErrorShown=true;
  countOutcome(group, success, cancelled);
  if (redraw) refreshStopButtons();
}

async function pruneNativeBatches() {
  // A native queue deletion need not send an execution event. Only prune
  // known IDs from before the snapshot, never newly queued work.
  if (!nativeBatches.size || captureBatch) return;
  const known = [...nativeBatches.keys()];
  try {
    const { queue_running, queue_pending } = await request("/queue", { cache: "no-store" });
    if (!Array.isArray(queue_running) || !Array.isArray(queue_pending)) return;
    const present = new Set([...queue_running, ...queue_pending].map(item => String(item[1])));
    for (const id of known) {
      if (!present.has(id) && generation?.canvas !== id) {
        const entry = await generationHistory({ id });
        const result = historyOutcome(entry, nativeBatches.has(id) ? id : null);
        forgetNativeJob(id, result === "complete", false, !entry || result === "cancelled");
      }
    }
    refreshStopButtons();
  } catch { /* A later queue event will reconcile the remaining IDs. */ }
}

function nativeBatchEvent(type, detail) {
  if (detail?.prompt_id == null) return;
  const id = String(detail.prompt_id);
  const group = nativeBatches.get(id);
  if (["execution_success", "execution_error", "execution_interrupted"].includes(type)) {
    if (captureBatch?.inFlight && !group) captureBatch.early.set(id, type);
    forgetNativeJob(id, type === "execution_success", true, type === "execution_interrupted");
  } else if (group && group.current !== id && ["execution_start", "progress_state", "progress"].includes(type)) {
    group.current = id;
    refreshStopButtons();
  }
}

// The approved file contains real, nonzero random seeds. Leave the file and
// loaded settings untouched. At the first queue event only, advance each
// unedited preset seed before Comfy serializes it, including on the canvas.
const PRESET_DRAWS = Object.freeze({
  "11": 1041974050822631,
  "18": 267152362415281,
  "22": 233376032444550,
  "32": 761374677921034,
  "33": 596890030092758,
  "35": 578826043829530,
  "39": 867763062148080,
  "43": 246714143582669,
  "47": 72426569841810,
  "51": 267624833248965,
  "55": 243449166420698,
  "59": 663107751826751,
  "63": 535603730926436
});
function advancePresetDraws() {
  const g=graph();
  if(!SUPPORTED_WORKFLOW_VERSIONS.includes(g?.extra?.visual_finisher_version) || !g.getNodeById ||
     g.getNodeById(13)?.type!=="RestoreStudioAnchor") return;
  for(const [id,value] of Object.entries(PRESET_DRAWS)) {
    const n=g.getNodeById(Number(id));
    if(!n || (n.mode??0)!==0 || !["KSampler","FaceDetailer","DPRandomGenerator"].includes(n.type) ||
        n.inputs?.some(field=>field.name==="seed" && field.link!=null)) continue;
    const seed=n.widgets?.find(widget=>widget.name==="seed");
    if(seed?.value!==value || seedMode({node:n,widget:seed})?.widget.value!=="randomize") continue;
    const draw=randomSeedValue();
    seed.value=draw && draw!==value ? draw : 1;
  }
}

function trackCanvasSubmissions() {
  api.addEventListener("promptQueueing", advancePresetDraws);
  api.addEventListener("promptQueueing", ({ detail }) => {
    // Another extension/request may overlap this one. Never merge submissions.
    if (captureBatch) {
      captureBatch.finish(false);
      return;
    }
    const { requestId, batchCount } = detail ?? {};
    if (requestId == null || !Number.isSafeInteger(batchCount) || batchCount < 2 ||
        generation?.submitting || !api.clientId || typeof api.queuePrompt !== "function") return;
    const queue = api.queuePrompt;
    const group = { native: true, graph: graph(), workflow: workflowKey(), client: api.clientId,
      requestId, count: batchCount, pending: new Map(), early: new Map(), accepted: 0,
      completed: 0, settled: 0, started: Date.now() };
    let resolve, timer;
    group.ready = new Promise(done => { resolve = done; });
    group.finish = valid => {
      if (captureBatch !== group) return;
      captureBatch = null;
      clearTimeout(timer);
      if (api.queuePrompt === observe) api.queuePrompt = queue;
      if (!valid) {
        for (const id of group.pending.keys()) nativeBatches.delete(id);
        if (generation?.group === group) generation.group = null;
      }
      group.early.clear();
      resolve(valid);
      refreshStopButtons();
      if (dialog?.open && generation) renderGenerationControls();
    };
    function arm() {
      clearTimeout(timer);
      timer = setTimeout(() => group.finish(false), 60000);
    }
    async function observe(...args) {
      const data = args[1];
      const workflowId = data?.workflow?.id;
      if (captureBatch !== group || !ownsBatch(group) || !workflowId ||
          (group.workflowId && workflowId !== group.workflowId) || group.inFlight ||
          group.accepted >= group.count || !Object.values(data.output ?? {}).some(node =>
            node.class_type === "SaveImage" || node.class_type === "PreviewImage")) {
        group.finish(false);
        return queue.apply(this, args);
      }
      group.workflowId = workflowId;
      group.inFlight = true;
      let response;
      try { response = await queue.apply(this, args); }
      catch (error) { group.finish(false); throw error; }
      finally { group.inFlight = false; }
      if (captureBatch !== group) return response;
      const id = String(response?.prompt_id ?? "");
      if (!id || nativeBatches.has(id)) {
        group.finish(false);
        return response;
      }
      group.accepted++;
      group.pending.set(id, null);
      nativeBatches.set(id, group);
      if (generation?.canvas === id || canvasActivity?.id === id) group.current = id;
      if (generation?.canvas === id) generation.group = group;
      if (group.early.has(id)) {
        const event = group.early.get(id);
        forgetNativeJob(id, event === "execution_success", true, event === "execution_interrupted");
      }
      group.early.clear();
      arm();
      if (group.accepted === 1) {
        refreshStopButtons();
        if (dialog?.open && generation?.group === group) renderGenerationControls();
      }
      return response;
    }
    captureBatch = group;
    api.queuePrompt = observe;
    arm();
  });
  api.addEventListener("promptQueued", ({ detail }) => {
    const group = captureBatch;
    if (group && detail?.requestId === group.requestId) {
      group.finish(!group.inFlight && group.accepted === detail.batchCount && group.accepted === group.count);
    }
  });
}

function generationGroup(run) {
  return run?.group ?? run;
}

function toolbarGroup() {
  if (job || reconnecting) return null;
  if (generation) {
    const group = generationGroup(generation);
    return group.count > 1 && activeGenerationOutput(generation.output) &&
      (!group.native || ownsBatch(group)) ? group : null;
  }
  const group = nativeBatches.get(canvasActivity?.id);
  return group && ownsBatch(group) ? group : null;
}

function currentJobId(group) {
  return group.native ? group.current : group.active?.id;
}

function refreshBatchControls(group) {
  refreshStopButtons();
  if (generation && generationGroup(generation) === group && dialog?.open) {
    renderGenerationControls();
    updateGenerationStatus(generation);
  }
}

function generationSummary(group) {
  const cancelled = group.cancelled ?? 0;
  const failed = group.failed ?? 0;
  const skipped = Math.max(0, group.count - group.settled);
  const parts = [t(103, group.completed, cancelled, failed)];
  if (skipped) parts.push(t(104, skipped));
  if (group.lateStop) parts.push(t(105));
  return parts.join(" · ");
}

function showGenerationSummary(group) {
  if (!dialog?.open || group.pending.size || group.submitting || captureBatch === group ||
      (generation && generationGroup(generation) !== group) ||
      (group.native ? !ownsBatch(group) : !activeGenerationOutput(group.output))) return;
  showStatus(generationSummary(group), Boolean((group.failed && !group.vfErrorShown) || group.lateStop),false);
  renderProgress({ overall: group.completed / group.count, fraction: 0 }, group.completed === group.count, group);
}

function renderGenerationControls() {
  if (!ui?.generate) return;
  const count = queueCountControl();
  const size = batchSizeControl();
  const locked = Boolean(connecting || generation || job || restoring || choosingFolder);
  renderParameterControls(locked);
  const issue = generation ? "" : generationIssue(context?.prompt, context?.target?.id, objectInfo);
  const nativeQueue = typeof app.queuePrompt === "function" && typeof api.queuePrompt === "function";
  updateBatchField(ui.batchCount, count, locked);
  updateBatchField(ui.batchSize, size, locked);
  const group = generationGroup(generation);
  const multi = group?.count > 1;
  const stopping = group?.cancelling || Boolean(group?.stoppingId);
  const unavailable = stopping || reconnecting || Boolean(generation?.canvas && !canvasOutputMatches(generation.output));
  const caption=!generation?1:stopping&&!group.cancelling?5:multi?4:stopping?6:2;
  vfMark(ui.generate,caption);
  ui.generate.textContent=t(caption);
  ui.generate.dataset.stopping = String(Boolean(generation));
  ui.generate.disabled = generation ? unavailable || (multi && !currentJobId(group)) :
    locked || Boolean(issue) || app.processingQueue === true || !count || count.value > count.max || !nativeQueue || !currentGenerationOutput();
  ui.stopBatch.hidden = !multi;
  ui.stopBatch.disabled = !multi || unavailable;
  vfMark(ui.stopBatch,group?.cancelling?8:7);
  ui.stopBatch.textContent = group?.cancelling ? t(8) : stopBatchLabel;
  ui.generatedTab.disabled = Boolean(job) || (!generation && !generatedFiles().length && gallery !== "generated");
  ui.generationHint.textContent = issue || (!count || !nativeQueue ? t(106) :
    previewCapabilities && !previewCapabilities.generation_terminal ? t(107) :
    !size && currentGenerationOutput() ? t(108) : "");
}

function updateGenerationStatus(run) {
  if (!dialog?.open || !activeGenerationOutput(run.output)) return;
  const group = generationGroup(run);
  if (!group.pending.size && !group.submitting &&
      (group.completed !== group.count || group.lateStop || group.native)) {
    showGenerationSummary(group);
    return;
  }
  if (group.count > 1 && (generation === run || group.native)) {
    const progress = t(109, group.settled, group.count);
    const status = group.cancelling ? t(8) :
      group.stoppingId ? t(110) :
      group.settled === group.count ? t(111) :
      group.native ? t(112) : t(113);
    showStatus(status + " · " + progress);
  } else if (generation === run) {
    showStatus(run.cancelling ? t(6) :
      run.canvas ? t(112) :
      t(114, run.settled, run.count));
  } else if (run.withImages === run.count) {
    showStatus(t(115, run.count, run.count));
  } else if (run.stopRequested) {
    showStatus(t(116, run.withImages, run.count),false,false);
  } else {
    showStatus(t(117, run.withImages, run.count), true);
  }
}

function wrapUpGeneration(run) {
  if (generation !== run) return;
  if (!run.submitting && !run.pending.size) generation = null;
  refreshStopButtons();
  if (dialog?.open) {
    renderControls();
    renderGenerationProgress(run);
  }
  updateGenerationStatus(run);
  if (!generation && run.canvas && canvasActivity && canvasActivity.id !== run.canvas) void followCanvas();
}

function generatedReferences(images) {
  return Array.isArray(images) ? images.filter(file => file?.filename && ["output", "temp"].includes(file.type)) : [];
}

function finishGenerationBatch(run, batch, images, complete = false, cancelled = false) {
  if (generation !== run || !run.pending.delete(batch.id)) return;
  if (!complete && !cancelled && ui?.vfFailedPrompts?.has(String(batch.id)))
    generationGroup(run).vfErrorShown=true;
  if (run.group) forgetNativeJob(batch.id, complete, true, cancelled);
  if (complete && (run.cancelling || run.stoppingId === batch.id)) run.lateStop = true;
  if (run.canvas && canvasActivity?.id === batch.id) canvasActivity = null;
  if (run.stoppingId === batch.id) run.stoppingId = null;
  countOutcome(run, complete, cancelled);
  if (run.active === batch) {
    run.active = null;
    run.previewBatch = null;
    clearPreview();
  }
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
  if (run.canvas && dialog?.open && gallery === "generated") renderGallery();
}

async function generationHistory(batch) {
  const history = await request(`/history/${encodeURIComponent(batch.id)}`);
  return history[batch.id];
}

function settleHistory(run, batch, entry) {
  const result = historyOutcome(entry, generation===run && run.pending.has(batch.id) ? batch.id : null);
  const complete = result === "complete";
  finishGenerationBatch(run, batch, complete ? entry.outputs?.[run.output.id]?.images : [],
    complete, result === "cancelled" || (!entry && (run.stopRequested || run.stoppingId === batch.id)));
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
        settleHistory(run, batch, entry);
        return;
      }
    }
    finishGenerationBatch(run, batch, [], true);
  } finally {
    batch.reading = false;
  }
}

function canvasOutputMatches(output) {
  return activeGenerationOutput(output) && context?.target?.id === output.id &&
    context.graph === output.graph && context.workflowKey === output.workflow;
}

// Keep progress and one frame per node for the two most recent preview nodes.
// These events identify a candidate, never permission to display or stop it.
function rememberCanvasEvent(type, detail) {
  if (!detail?.prompt_id || job || (generation && !generation.canvas)) return;
  const id = String(detail.prompt_id);
  if (["execution_success", "execution_error", "execution_interrupted"].includes(type)) {
    if (canvasActivity?.id === id) canvasActivity = null;
    if (canvasLookup?.id === id || !canvasLookup?.id) canvasLookup = null;
    return;
  }
  if (generation?.canvas === id || type === "executed") return;
  if (canvasActivity?.id !== id) {
    if (type !== "execution_start" && type !== "progress" && type !== "progress_state") return;
    canvasActivity = { id, started: Date.now(), workflow: workflowKey(), graph: graph(), frames: new Map() };
    if (dialog?.open && !generation) void followCanvas();
  }
  const activity = canvasActivity;
  if (type === "execution_cached") activity.cached = detail;
  if (type === "progress_state") {
    activity.state = detail;
    activity.step = null;
    const running = Object.entries(detail.nodes ?? {}).filter(([, state]) => state.state === "running");
    activity.running = new Set(running.map(([id, state]) => String(state.display_node_id ?? id)));
    const current = running.find(([, state]) => state.max > 1) ?? running[0];
    activity.node = current && String(current[1].display_node_id ?? current[0]);
  }
  if (type === "progress") {
    activity.step = detail;
    if (detail.node != null) {
      activity.node = String(detail.node);
      if (!activity.running?.has(activity.node)) activity.running = null;
    }
  }
}

async function followCanvas() {
  if (!dialog?.open || generation || job || restoring || choosingFolder || reconnecting || !api.clientId) return;
  const output = currentGenerationOutput();
  const workflowId = context?.workflow?.id;
  if (!output || !workflowId || workflowId === "00000000-0000-0000-0000-000000000000") return;
  const lookup = canvasLookup = { id: canvasActivity?.id };
  try {
    const { queue_running: running } = await request("/queue", { cache: "no-store" });
    if (canvasLookup !== lookup || !dialog.open || generation || job || restoring || choosingFolder ||
        !canvasOutputMatches(output) || context.workflow?.id !== workflowId || !Array.isArray(running)) return;
    const matches = running.filter(([, id, prompt, extra, targets]) =>
      id && extra?.client_id === api.clientId &&
      (extra?.extra_pnginfo?.workflow?.id ?? extra?.workflow_metadata?.workflow_id) === workflowId &&
      prompt?.[output.id]?.class_type === context.prompt[output.id].class_type &&
      Array.isArray(targets) && targets.some(target => String(target) === output.id));
    if (matches.length !== 1) return;
    const [, id, prompt] = matches[0];
    const activity = canvasActivity?.id === id ? canvasActivity : null;
    if (activity && (activity.workflow !== output.workflow || activity.graph !== output.graph)) return;
    const stages = generationStages(prompt, discover(prompt).find(target => target.id === output.id));
    const batch = { id, order: 0, progress: new JobProgress(stages) };
    const run = { canvas: id, output, active: batch, pending: new Map([[id, batch]]), count: 1,
      settled: 0, completed: 0, withImages: 0, shown: -1, progressOrder: 0, started: activity?.started ?? Date.now() };
    const group = nativeBatches.get(id);
    if (group && ownsBatch(group) && group.workflowId === workflowId) {
      run.group = group;
      group.current = id;
    }
    generation = run;
    refreshStopButtons();
    if (activity) canvasActivity = null;
    changeGallery("generated", 0);
    for (const [type, data] of [["execution_cached", activity?.cached], ["progress_state", activity?.state],
      ["progress", activity?.step]]) {
      if (data) generationEvent(type, data);
    }
    renderGenerationProgress(run);
    updateGenerationStatus(run);
    if (activity) {
      for (const [node, { blob, metadata }] of activity.frames) {
        const stage = batch.progress.byId.get(node);
        if (stage?.sampler) batch.mainFrame = { stage, blob };
        if (stage?.group === "detailer" && stage === batch.progress.stage &&
            allowDetailPreview(batch.progress, stage, metadata, batch.id)) {
          batch.detailFrame = { stage, blob };
        }
      }
      replayCanvasFrames(run);
    }
  } catch {
    // A missing queue or an unsupported graph must not block the regular panel.
  } finally {
    if (canvasLookup === lookup) canvasLookup = null;
  }
}

function generationDetailEnabled(stage) {
  return stage?.group === "detailer" && detailEnabled && preferences.live &&
    (ui.previewSettings.hidden || previewEnabled(stage));
}

function canvasSamplerEnabled(stage) {
  return stage?.sampler && (!stage.group || ui.previewSettings.hidden || previewEnabled(stage));
}

function replayCanvasFrames(run) {
  if (!run.active || run.stopRequested || !dialog.open || !preferences.live || !canvasOutputMatches(run.output)) return;
  const { mainFrame, detailFrame, progress } = run.active;
  if (canvasSamplerEnabled(mainFrame?.stage)) void decodePreview(mainFrame.blob, false);
  if (detailFrame && detailFrame.stage === progress.stage && !run.active.detailEnded &&
      generationDetailEnabled(detailFrame.stage)) {
    void decodePreview(detailFrame.blob, true);
  }
}

// Tagged frames can arrive between progress_state and the per-node progress event.
// Resolve the sender within this job's active nodes, never by list position.
function previewSender(metadata, jobId, current, running) {
  if (!metadata) return current;
  if (String(metadata.jobId ?? metadata.prompt_id) !== jobId) return;
  const ids = [metadata.nodeId ?? metadata.node_id, metadata.displayNodeId ?? metadata.display_node_id];
  for (const id of ids) {
    if (id != null && (String(id) === current || running?.has(String(id)))) return String(id);
  }
}

// Untagged images have no reliable owner across detailer transitions. A progress
// tick, a timeout or an empty canvas cannot prove which node sent the image.
function allowDetailPreview(progress, stage, metadata, jobId) {
  if (progress.stage !== stage) return false;
  const node = metadata?.nodeId ?? metadata?.node_id;
  const display = metadata?.displayNodeId ?? metadata?.display_node_id;
  const owner = metadata?.jobId ?? metadata?.prompt_id;
  if (owner != null && String(owner) !== String(jobId)) return false;
  if (node != null && progress.byId.has(String(node)) && String(node) !== stage.id) return false;
  if (node != null || display != null) {
    if (String(node) !== stage.id && String(display) !== stage.id) return false;
    if (owner != null) return true;
  }
  if (!progress.multipleDetailers) return true;
  if (!progress.reportedUntagged && ui.maskLabel) {
    progress.reportedUntagged = true;
    (ui.vfMasks??=[]).push([118]);
    ui.maskMessage = [ui.maskMessage, t(118)].filter(Boolean).join(" · ");
    ui.maskLabel.textContent = ui.maskMessage;
  }
  return false;
}

function generationNodeBoundary(node) {
  if (canvasActivity) canvasActivity.node = null;
  if (!generation) return;
  generation.previewBatch = null;
  const batch = generation.active;
  const previous = batch?.progress.stage;
  if (previous?.group !== "detailer" || String(node) === previous.id) return;
  // The frontend sends executing before progress. Do not replay the old slot
  // or let a late frame through during this gap, even when decoding is pending.
  batch.detailEnded = previous.id;
  batch.detailFrame = null;
  clearPreview();
  if (gallery === "generated") replayCanvasFrames(generation);
}

function generationPreview(blob, metadata) {
  const run = generation;
  if (!run) {
    const activity = canvasActivity;
    if (job || !activity?.node || !preferences.live) return;
    const sender = previewSender(metadata, activity.id, activity.node, activity.running);
    if (!sender) return;
    activity.frames.delete(sender);
    activity.frames.set(sender, { blob, metadata });
    if (activity.frames.size > 2) activity.frames.delete(activity.frames.keys().next().value);
    return;
  }
  const group = generationGroup(run);
  if (group.stopRequested || group.stoppingId || job || !preferences.live ||
      !activeGenerationOutput(run.output) || context?.target?.id !== run.output.id) return;
  const batch = run.active;
  if (!batch || !run.pending.has(batch.id) || (!metadata && run.previewBatch !== batch)) return;
  const sender = previewSender(metadata, batch.id, batch.progress.current, batch.progress.running);
  const stage = batch.progress.byId.get(sender);
  if (!stage) return;
  const detail = stage.group === "detailer";
  if (detail && (batch.detailEnded || !allowDetailPreview(batch.progress, stage, metadata, batch.id))) return;
  if (detail ? !generationDetailEnabled(stage) : !canvasSamplerEnabled(stage)) return;
  batch[detail ? "detailFrame" : "mainFrame"] = { stage, blob };
  if (dialog?.open && gallery === "generated") void decodePreview(blob, detail);
}

function generationEvent(type, detail) {
  const run = generation;
  if (type==="executed" && run?.pending?.has(String(detail?.prompt_id))) detailResult(detail);
  if (!run || !detail?.prompt_id || (type === "executed" && String(detail.node) !== run.output.id)) return;
  const id = String(detail.prompt_id);
  if (run.previewBatch && run.previewBatch.id !== id) run.previewBatch = null;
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
  } else if (type === "execution_error" || type === "execution_interrupted") {
    finishGenerationBatch(run, batch, [], false, type === "execution_interrupted");
  } else if (batch.order >= run.progressOrder) {
    const previous = run.active?.progress.stage;
    run.progressOrder = batch.order;
    const changed = run.active !== batch;
    run.active = batch;
    if (changed) refreshBatchControls(generationGroup(run));
    if (type === "progress_state") batch.progress.updateNodeStates(detail.nodes);
    else {
      if (type === "progress" && detail.node != null && batch.progress.current !== String(detail.node)) {
        batch.progress.update({ type: "executing", data: detail });
      }
      batch.progress.update({ type, data: detail });
    }
    if (batch.detailEnded && batch.progress.current !== batch.detailEnded) batch.detailEnded = null;
    markCurrentSlot(batch.progress.stage);
    const lastDetail = batch.detailFrame?.stage ?? (previous?.group === "detailer" ? previous : null);
    if (lastDetail && lastDetail !== batch.progress.stage) {
      batch.detailFrame = null;
      clearPreview();
      if (gallery === "generated") replayCanvasFrames(run);
    }
    if (type === "progress" || type === "progress_state") {
      run.previewBatch = batch.progress.stage?.group === "detailer" ||
        batch.progress.stage?.sampler ? batch : null;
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
      if (!entry && batch === run.active && (run.cancelling || run.stoppingId === batch.id)) continue;
      settleHistory(run, batch, entry);
    }
  } catch {
    // A socket reconnect or another native queue update will retry recovery.
  } finally {
    run.recovering = false;
  }
}

async function stopGeneration(all = true, fromToolbar = false) {
  const group = fromToolbar ? toolbarGroup() : generationGroup(generation);
  if (!group || group.cancelling || group.stoppingId || reconnecting ||
      (group.native && !ownsBatch(group)) ||
      (!fromToolbar && generation?.canvas && !canvasOutputMatches(generation.output))) return;
  const one = !all && group.count > 1;
  // Freeze the clicked ID. If this job finishes before cancellation, never target its successor.
  const current = currentJobId(group);
  if (one && (!current || !group.pending.has(current))) return;
  if (one) group.stoppingId = current;
  else group.stopRequested = group.cancelling = true;
  const attached = generation && generationGroup(generation) === group ? generation : null;
  if (attached) clearPreview();
  refreshBatchControls(group);
  try {
    if (!one) {
      // Panel submissions stop at the next iteration. Native ComfyUI finishes
      // submitting its own request before we cancel the verified set of IDs.
      if (group.native && !(await group.ready)) throw new Error(t(353));
      if (!group.native) await group.submission?.catch(() => {});
    }
    const ids = one ? [current] : [...group.pending.keys()].reverse();
    if (!ids.length) {
      if (group.count > 1) showGenerationSummary(group);
      return;
    }
    // Remove only this batch's pending IDs. A currently running job cannot be
    // deleted from the queue. Never send a global interrupt or clear the queue.
    if (!one && (ids.length > 1 || !current)) {
      await stopRequest("/queue", { delete: ids });
    }
    if (current && ids.includes(current) && group.pending.has(current)) {
      await stopRequest("/interrupt", { prompt_id: current });
    }
    await reconcileStopped(group, ids, current);
  } catch {
    group.stoppingId = null;
    group.stopRequested = group.cancelling = false;
    refreshBatchControls(group);
    throw new Error(t(119));
  }
}

async function stopRequest(path, body) {
  // ComfyUI normally returns HTTP 200 with an empty body for both operations.
  const response = await api.fetchApi(path, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(t(354));
}

async function reconcileStopped(group, ids, interrupted) {
  const targets = new Set(ids);
  const pending = () => ids.some(id => group.pending.has(id));
  // An HTTP acknowledgement does not mean the sampler has stopped. Recheck
  // the exact IDs. Never follow a successor outside the original stop set.
  for (const wait of [0, 250, 750, 1500, 2500]) {
    if (!pending()) break;
    if (wait) await new Promise(resolve => setTimeout(resolve, wait));
    if (!pending()) break;
    const { queue_pending, queue_running } = await request("/queue", { cache: "no-store" });
    if (!Array.isArray(queue_pending) || !Array.isArray(queue_running)) throw new Error(t(355));
    const waiting = new Set(queue_pending.map(item => String(item[1])));
    const running = new Set(queue_running.map(item => String(item[1])));
    for (const id of running) {
      if (!targets.has(id) || !group.pending.has(id)) continue;
      if (interrupted !== id || wait === 750) {
        await stopRequest("/interrupt", { prompt_id: id });
        interrupted = id;
      }
    }
    for (const id of ids) {
      if (!group.pending.has(id) || running.has(id) || waiting.has(id)) continue;
      const run = generation && generationGroup(generation) === group ? generation : null;
      const batch = run?.pending.get(id);
      if (batch?.reading) continue;
      // Already-finished tasks can race the stop. Check history even when a
      // websocket event has been lost. Dequeued requests have no history.
      const entry = await generationHistory({ id });
      if (!group.pending.has(id)) continue;
      // A running job must leave a terminal event or history record. Only a
      // pending removal can be confirmed by disappearance alone.
      if (!entry && id === interrupted) continue;
      if (batch && generation === run) {
        if (!entry) finishGenerationBatch(run, batch, [], false, true);
        else settleHistory(run, batch, entry);
      } else if (group.native) {
        const result = historyOutcome(entry, nativeBatches.has(id) ? id : null);
        forgetNativeJob(id, result === "complete", false, !entry || result === "cancelled");
      }
    }
  }
  if (pending()) throw new Error(t(356));
  refreshBatchControls(group);
  if (group.native && group.count > 1) showGenerationSummary(group);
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
  if (pendingMainPrompts()) return;
  if (preflighting || connecting || generation || job || restoring || choosingFolder || toolbarBusy || app.processingQueue) return;
  const count = queueCountControl();
  const output = currentGenerationOutput();
  const queue = api.queuePrompt;
  if (!count || count.value > count.max || !output || typeof queue !== "function" || typeof app.queuePrompt !== "function") return;
  const issue = generationIssue(context.prompt, output.id, objectInfo);
  if (issue) return showStatus(issue, true);
  let checked;
  if (ui.risk) {
    if(preflighting) return;
    preflighting=true;
    try {
      ui.riskMode="generate";
      const g=graph(), flow=workflowKey();
      const snapshot=await app.graphToPrompt(g);
      memorySample=await queryMemory();
      const target=discover(snapshot.output).find(item=>item.id===output.id);
      if(!target || context?.target?.id!==output.id) return;
      checked=estimateResolution(snapshot.output,target,null,memorySample);
      renderRisk();
      if(!dialog.open || g!==graph() || flow!==workflowKey() || !activeGenerationOutput(output) ||
          !(await confirmResolution(checked)) || !dialog.open || !activeGenerationOutput(output) || context?.target?.id!==output.id ||
          generation || job || connecting || restoring || app.processingQueue) return;
    } finally {preflighting=false}
  }
  const run = { count: count.value, output, pending: new Map(), submitting: true, settled: 0, completed: 0,
    withImages: 0, shown: -1, progressOrder: -1, started: Date.now() };
  const terminal = { id: newJobToken(), count: run.count, sent: false, accepted: [] };
  generation = run;
  resetSlotReport();
  refreshStopButtons();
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
    // Revalidate the actual serialized payload, including edits since the last panel refresh.
    const issue = generationIssue(args[1].output, output.id, objectInfo);
    if (issue) throw new Error(issue);
    const order = nextOrder++;
    const submitted = args[1].output;
    const selected = discover(submitted).find(item => item.id === output.id) ?? output;
    if(checked && riskKey(estimateResolution(submitted,selected))!==riskKey(checked))
      throw new Error(t(120));
    const stages = generationStages(submitted, selected);
    // Match post-processing quality for this panel request only. ComfyUI's
    // auto mode can choose Latent2RGB. Check the submitted graph, since an
    // inactive or unrelated FaceDetailer can still be present in the prompt.
    const options = args[2];
    if (preferences.live && detailEnabled && !Array.isArray(options) &&
        (!options?.previewMethod || ["default", "none", "auto", "latent2rgb"].includes(options.previewMethod)) &&
        stages.some(generationDetailEnabled)) {
      args[2] = { ...options, previewMethod: "taesd" };
    }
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
      // The native queue may consume a validation error before it reaches watch().
      if (dialog?.open && error?.response && (error.response.error || error.response.node_errors)) {
        run.vfErrorShown=true;
        vfReportedSubmissions.add(error);
        vfCanvasNotice(error.response,true);
      }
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
  showStatus(t(121));
  try {
    const previous = kind === "source" ? preferences.root : preferences.resultsFolder;
    const response = await request(ROUTE + "/choose-folder", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind, previous }),
    });
    if (response.cancelled) {
      showStatus(t(122));
      return;
    }
    if (kind === "source") Object.assign(preferences, { root: response.folder, folder: "", sourcePath: response.path });
    else Object.assign(preferences, { resultsFolder: response.folder, resultsPath: response.path });
    storePreferences();
    showStatus(t(123));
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
  ui.configuredSources.replaceChildren(element("option", { value: "", text: t(124) }),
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

// The workflow tracker listens to canvas events separately from graph hooks.
// Finish a checkpoint edit before a later detector replacement starts.
function withCanvasUndo(edit) {
  const canvas = app.canvas;
  const tracker = app.extensionManager?.workflow?.activeWorkflow?.changeTracker;
  const events = canvas?.emitBeforeChange && canvas?.emitAfterChange;
  if (events) canvas.emitBeforeChange();
  else tracker?.beforeChange?.();
  try {
    edit();
  } finally {
    if (events) canvas.emitAfterChange();
    else tracker?.afterChange?.();
  }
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
      if (inputs) inputs[field] = widget.value;
      node.onWidgetChanged?.(field, widget.value, previous, widget);
      node.graph?.incrementVersion?.();
      node.setDirtyCanvas?.(true, true);
    }
  } finally {
    current.afterChange?.();
  }
}

// A canvas edit chooses the plain branch on that side only. Work from the
// live links, even before the panel has ever been opened. Never copy text.
function useEditedCanvasPrompt(event) {
  const area = event.target;
  if (!event.isTrusted || area?.tagName !== "TEXTAREA" || event.isComposing ||
      (event.type === "compositionend" && !event.data) || app.configuringGraph) return;
  const current = app.canvas?.graph;
  if (!current || current !== graph() || dialog?.contains?.(area)) return;

  // The native renderer uses the widget's own element. A Vue node can
  // render a different textarea identified by the containing node and row.
  const owner = area.closest?.("[data-node-id]");
  const row = area.closest?.("[data-widget-name]");
  const type = node => node?.comfyClass ?? node?.type;
  const live = node => node?.graph === current && (node.mode ?? 0) === 0;
  const port = (node, name) => node.inputs?.findIndex(slot => slot.name === name) ?? -1;
  const source = (node, name) => {
    const index = port(node, name);
    return index < 0 ? null : node.getInputNode?.(index);
  };
  const changes = [];
  for (const gate of current.nodes ?? current._nodes ?? []) {
    if (type(gate) !== "RestoreStudioTextStage" || !live(gate) ||
        gate.widgets?.find(w => w.name === "stage")?.value !== "dynamic" ||
        gate.inputs?.some(p => (p.name === "enabled" || p.name === "stage") && p.link != null)) continue;
    const widget = gate.widgets.find(w => w.name === "enabled");
    if (widget?.value !== true) continue;
    const plain = source(gate, "on_false");
    if (!live(plain) || type(plain) !== "PrimitiveStringMultiline" ||
        plain.inputs?.some(p => p.name === "value" && p.link != null) ||
        type(source(gate, "on_true")) !== "DPRandomGenerator") continue;
    const text = plain.widgets?.find(w => w.name === "value");
    if (!text || typeof text.value !== "string") continue;
    const native = (text.element ?? text.inputEl) === area;
    const vue = owner?.dataset.nodeId === String(plain.id) &&
      owner.dataset.nodeType === type(plain) && row?.dataset.widgetName === "value";
    if (!native && !vue) continue;
    changes.push({ node:gate, widget, field:"enabled", value:false });
  }
  if (!changes.length) return;
  writeGraphWidgets(changes);
  if (dialog?.open) queueMicrotask(() => refreshWorkflow());
}

function parameterWidget(key, source = context?.parameterSources?.[key]) {
  if (!source || context.graph !== graph() || context.workflowKey !== workflowKey()) return null;
  const { id, field } = source;
  const record = context.prompt[id];
  const node = outputNode(context.graph, id);
  const widget = node?.widgets?.find(item => item.name === field);
  const valueType = key === "checkpoint" || isSamplingField(key) ? "string" : "number";
  if (!widget || (node.mode ?? 0) !== 0 || (node.comfyClass ?? node.type) !== record?.class_type ||
      typeof record.inputs?.[field] !== valueType || typeof widget.value !== valueType ||
      node.inputs?.some(slot => slot.name === field && slot.link != null)) return null;
  const modelInfo = objectInfo?.[record.class_type]?.input;
  const definition = modelInfo?.required?.[field] ?? modelInfo?.optional?.[field];
  return { node, widget, field, inputs: record.inputs, definition };
}

function seedMode(control) {
  if (!control) return null;
  const { node, widget } = control;
  const mode = widget.linkedWidgets?.find(item => ["fixed", "randomize"].every(value => item.options?.values?.includes?.(value))) ??
    node.widgets.find(item => item.name === "control_after_generate");
  return mode && typeof mode.value === "string" ? { node, widget: mode, field: mode.name } : null;
}

const seedObservers = new WeakSet();

function observeCanvasSeed(node) {
  if (seedObservers.has(node)) return;
  seedObservers.add(node);
  const previous = node.onWidgetChanged;
  node.onWidgetChanged = function (field, value, oldValue, ...args) {
    const result = previous?.call(this, field, value, oldValue, ...args);
    // ComfyUI's queue changes the seed directly. A canvas edit calls onWidgetChanged.
    const control = parameterWidget("seed");
    if (control?.node === this && control.field === field && value !== oldValue && !app.processingQueue) {
      const mode = seedMode(control);
      if (mode && mode.widget.value !== "fixed") {
        mode.widget.value = "fixed";
        mode.widget.callback?.("fixed", app.canvas, this);
        this.setDirtyCanvas?.(true, true);
      }
      if (dialog?.open) queueMicrotask(() => renderGenerationControls());
    }
    return result;
  };
}

function checkpointOptions(control) {
  const { widget, definition } = control;
  const values = widget.options?.values;
  const listed = typeof values === "function" ? values.call(widget, widget) : values;
  const options = Array.isArray(listed) ? listed : Array.isArray(definition?.[0]) ? definition[0] : definition?.[1]?.options;
  return [...new Set(Array.isArray(options) ? options.filter(value => typeof value === "string" && value) : [])];
}

function numericParameterRange(control) {
  const limits = control?.definition?.[1] ?? {};
  const options = control?.widget.options ?? {};
  return { min: limits.min ?? options.min, max: limits.max ?? options.max, step: limits.step };
}

function resolutionControls() {
  const width = parameterWidget("width");
  const height = parameterWidget("height");
  if (!width || !height || width.node !== height.node) return null;
  return { width, height };
}

function acceptsDimension(control, value) {
  const { min = 0, max = Infinity, step = 1 } = numericParameterRange(control);
  return Number.isSafeInteger(value) && value > 0 && value >= min && value <= max && (value - min) % step === 0;
}

function aspectRatio(width, height) {
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width <= 0 || height <= 0) return "—";
  // Preserve familiar labels such as 16:10 and 9:21 even for custom pixel sizes.
  for (const preset of RESOLUTION_PRESETS) {
    if (width * preset.height === height * preset.width) return preset.ratio;
    if (width * preset.width === height * preset.height) return preset.ratio.split(":").reverse().join(":");
  }
  let a = width;
  let b = height;
  while (b) [a, b] = [b, a % b];
  return `${width / a}:${height / a}`;
}

function renderResolutionControls(locked) {
  const controls = resolutionControls();
  const picker = ui.aspectRatio;
  const { hint, missing } = ui.parameters.width;
  picker.disabled = locked || !controls;
  if (!controls) {
    ui.swapResolution.disabled = true;
    picker.value = "";
    ui.currentRatio.textContent = "—";
    picker.title = missing;
    hint.textContent = missing;
    return;
  }
  const width = controls.width.widget.value;
  const height = controls.height.widget.value;
  const canSwap = acceptsDimension(controls.width, height) && acceptsDimension(controls.height, width);
  ui.swapResolution.disabled = locked || !canSwap;
  hint.textContent = canSwap ? "" : t(125);

  const ratio = aspectRatio(width, height);
  picker.title = `${ratio} · ${width}×${height}`;
  if (ui.currentRatio.textContent !== ratio) ui.currentRatio.textContent = ratio;
  let selected = "";
  for (const { preset, option } of ui.ratioOptions) {
    const matches = preset.width === width && preset.height === height;
    if (matches) selected = preset.ratio;
    const disabled = !acceptsDimension(controls.width, preset.width) || !acceptsDimension(controls.height, preset.height);
    if (option.disabled !== disabled) option.disabled = disabled;
    // Keep the closed field compact. Show the target dimensions for each alternative.
    const text = matches ? preset.ratio : `${preset.ratio} · ${preset.width}×${preset.height}`;
    if (option.textContent !== text) option.textContent = text;
  }
  if (picker.value !== selected) picker.value = selected;
}

function applyResolution(preset) {
  if (generation || job || restoring || choosingFolder) return;
  const controls = resolutionControls();
  if (!controls) return renderGenerationControls();
  const { width, height } = controls;
  const nextWidth = preset?.width ?? height.widget.value;
  const nextHeight = preset?.height ?? width.widget.value;
  if (!acceptsDimension(width, nextWidth) || !acceptsDimension(height, nextHeight)) return renderGenerationControls();
  const changes = [
    { ...width, value: nextWidth },
    { ...height, value: nextHeight },
  ];
  const previous = changes.map(({ widget }) => widget.value);
  try {
    writeGraphWidgets(changes);
  } catch (error) {
    // Keep both dimensions together if a node callback rejects one of the writes.
    changes.forEach(({ widget, inputs, field }, index) => {
      widget.value = previous[index];
      inputs[field] = previous[index];
    });
    throw error;
  } finally {
    renderGenerationControls();
  }
}

function swapResolution() {
  if (!ui.swapResolution.disabled) applyResolution();
}

function selectAspectRatio() {
  const picker = ui.aspectRatio;
  if (picker.disabled) return;
  const preset = RESOLUTION_PRESETS.find(item => item.ratio === picker.value);
  if (preset) return applyResolution(preset);
  renderGenerationControls();
  const width = ui.parameters.width.input;
  width.focus();
  width.select();
}

// Keep the bundled samples available when a saved tab predates the style library.
// This list is identical to the shipped SDXL examples. Never write it to a user graph.
const DEFAULT_STYLES = [
  {
    "name": "Supercar 00 - Original",
    "prompt": "(live-action science fiction film still, dramatic amber and blue lighting:1.23), (one adult woman standing on the right, beautiful face, full body from head to heels:1.27), (one full-size futuristic high-tech supercar parked on the left:1.12), wide shot, both fully in frame, open pavement between them, car roof level with her waist.\n\nShe fills 80 percent of the frame height, facing the viewer. Elegant futuristic pantsuit, (opaque fitted jacket fastened to the throat, high collar, fully covered chest:1.20), metallic trim, slim trousers, strappy high heels. The car sits slightly farther back, front three-quarter view, {metallic crimson red|pearl white|metallic sapphire blue|metallic emerald green|champagne gold|metallic titanium silver|glossy obsidian black|metallic orange|metallic violet|sunflower yellow} paint, Lamborghini angles blended with Ferrari curves, carbon fiber intakes, thin LED strips and forged wheels. Level view, heels and tires grounded on the same plaza.\n\nThe sun sinks behind distant towers. Amber backlight catches her hair and the roofline against deep blue shadows. A narrow shaft of light crosses the plaza. Anamorphic glow, rich film blacks, fine grain.",
    "negative_prompt": "flat daylight, flash photography, illustration, CGI, subtitles, black bars, empty scene, crowd, duplicates, close-up, cropped head, cut-off feet, cropped bumper, merge, merged body, merged car, woman fused with car, overlapping silhouettes, leaning on the hood, miniature, fisheye, forced perspective, distorted wheels, bad anatomy, bad figure, bad body fit, bad scale, bad position, bad foot, bad feet, bad high heels, extra limbs, cleavage, low neckline, plunging neckline, exposed chest, open jacket, exposed midriff, skirt, blur, text, watermark"
  },
  {
    "name": "Supercar 01 - 3D Render",
    "prompt": "(stylized 3D animated feature render, sculpted character and vehicle, ray tracing:1.28), (one adult woman standing on the right, beautiful face, full body from head to heels:1.27), (one full-size futuristic high-tech supercar parked on the left:1.12), wide shot, both fully in frame, open pavement between them, car roof level with her waist.\n\nShe fills 80 percent of the frame height, facing the viewer. Elegant futuristic pantsuit, (opaque fitted jacket fastened to the throat, high collar, fully covered chest:1.20), metallic trim, slim trousers, strappy high heels. The car sits slightly farther back, front three-quarter view, {metallic crimson red|pearl white|metallic sapphire blue|metallic emerald green|champagne gold|metallic titanium silver|glossy obsidian black|metallic orange|metallic violet|sunflower yellow} paint, Lamborghini angles blended with Ferrari curves, carbon fiber intakes, thin LED strips and forged wheels. Level view, heels and tires grounded on the same plaza.\n\nA futuristic city at sunset. Soft global illumination, individually groomed hair, tailored cloth simulation, beveled body panels, clearcoat reflections, detailed rubber tires and soft ambient occlusion at ground contact.",
    "negative_prompt": "live-action photo, ink outlines, oil painting, low-poly mesh, waxy skin, wireframe, jagged edges, empty scene, crowd, duplicates, close-up, cropped head, cut-off feet, cropped bumper, merge, merged body, merged car, woman fused with car, overlapping silhouettes, leaning on the hood, miniature, fisheye, forced perspective, distorted wheels, bad anatomy, bad figure, bad body fit, bad scale, bad position, bad foot, bad feet, bad high heels, extra limbs, cleavage, low neckline, plunging neckline, exposed chest, open jacket, exposed midriff, skirt, blur, text, watermark"
  },
  {
    "name": "Supercar 02 - Watercolor",
    "prompt": "(transparent watercolor on cold-pressed paper, luminous washes and white reserves:1.34), (one adult woman standing on the right, beautiful face, full body from head to heels:1.27), (one full-size futuristic high-tech supercar parked on the left:1.12), wide shot, both fully in frame, open pavement between them, car roof level with her waist.\n\nShe fills 80 percent of the frame height, facing the viewer. Elegant futuristic pantsuit, (opaque fitted jacket fastened to the throat, high collar, fully covered chest:1.20), metallic trim, slim trousers, strappy high heels. The car sits slightly farther back, front three-quarter view, {metallic crimson red|pearl white|metallic sapphire blue|metallic emerald green|champagne gold|metallic titanium silver|glossy obsidian black|metallic orange|metallic violet|sunflower yellow} paint, Lamborghini angles blended with Ferrari curves, carbon fiber intakes, thin LED strips and forged wheels. Level view, heels and tires grounded on the same plaza.\n\nA futuristic city dissolves into a pale rose and indigo sunset. Fine graphite lines define her features and the wheels. Crisp dry edges on the suit, bare white paper for reflections, delicate pigment granulation.",
    "negative_prompt": "photograph, CGI, oil paint, impasto, opaque acrylic, thick black outlines, dark muddy washes, empty scene, crowd, duplicates, close-up, cropped head, cut-off feet, cropped bumper, merge, merged body, merged car, woman fused with car, overlapping silhouettes, leaning on the hood, miniature, fisheye, forced perspective, distorted wheels, bad anatomy, bad figure, bad body fit, bad scale, bad position, bad foot, bad feet, bad high heels, extra limbs, cleavage, low neckline, plunging neckline, exposed chest, open jacket, exposed midriff, skirt, blur, text, watermark"
  },
  {
    "name": "Supercar 03 - Oil Painting",
    "prompt": "(traditional oil painting on linen, visible bristle strokes, rich impasto:1.32), (one adult woman standing on the right, beautiful face, full body from head to heels:1.27), (one full-size futuristic high-tech supercar parked on the left:1.12), wide shot, both fully in frame, open pavement between them, car roof level with her waist.\n\nShe fills 80 percent of the frame height, facing the viewer. Elegant futuristic pantsuit, (opaque fitted jacket fastened to the throat, high collar, fully covered chest:1.20), metallic trim, slim trousers, strappy high heels. The car sits slightly farther back, front three-quarter view, {metallic crimson red|pearl white|metallic sapphire blue|metallic emerald green|champagne gold|metallic titanium silver|glossy obsidian black|metallic orange|metallic violet|sunflower yellow} paint, Lamborghini angles blended with Ferrari curves, carbon fiber intakes, thin LED strips and forged wheels. Level view, heels and tires grounded on the same plaza.\n\nSunset over a futuristic city in ochre and ultramarine. Warm umber underpainting, luminous glazes on her face, thick palette-knife highlights on the fenders. Broken strokes of reflected light across the plaza.",
    "negative_prompt": "photograph, glossy CGI, digital airbrush, vector graphics, flat cel shading, picture frame, empty scene, crowd, duplicates, close-up, cropped head, cut-off feet, cropped bumper, merge, merged body, merged car, woman fused with car, overlapping silhouettes, leaning on the hood, miniature, fisheye, forced perspective, distorted wheels, bad anatomy, bad figure, bad body fit, bad scale, bad position, bad foot, bad feet, bad high heels, extra limbs, cleavage, low neckline, plunging neckline, exposed chest, open jacket, exposed midriff, skirt, blur, text, watermark"
  },
  {
    "name": "Supercar 04 - Anime",
    "prompt": "(hand-drawn anime illustration, crisp ink outlines, flat cel shading:1.34), (one adult woman standing on the right, beautiful face, full body from head to heels:1.27), (one full-size futuristic high-tech supercar parked on the left:1.12), wide shot, both fully in frame, open pavement between them, car roof level with her waist.\n\nShe fills 80 percent of the frame height, facing the viewer. Elegant futuristic pantsuit, (opaque fitted jacket fastened to the throat, high collar, fully covered chest:1.20), metallic trim, slim trousers, strappy high heels. The car sits slightly farther back, front three-quarter view, {metallic crimson red|pearl white|metallic sapphire blue|metallic emerald green|champagne gold|metallic titanium silver|glossy obsidian black|metallic orange|metallic violet|sunflower yellow} paint, Lamborghini angles blended with Ferrari curves, carbon fiber intakes, thin LED strips and forged wheels. Level view, heels and tires grounded on the same plaza.\n\nExpressive adult anime eyes, clean hair shapes and two-tone shadows on her suit. Bold ink contours and graphic bands of reflected sky across the body panels. A painted skyline of futuristic towers under peach sunset clouds.",
    "negative_prompt": "photograph, photorealism, skin pores, live action, CGI, painterly smudges, chibi, empty scene, crowd, duplicates, close-up, cropped head, cut-off feet, cropped bumper, merge, merged body, merged car, woman fused with car, overlapping silhouettes, leaning on the hood, miniature, fisheye, forced perspective, distorted wheels, bad anatomy, bad figure, bad body fit, bad scale, bad position, bad foot, bad feet, bad high heels, extra limbs, cleavage, low neckline, plunging neckline, exposed chest, open jacket, exposed midriff, skirt, blur, text, watermark"
  },
  {
    "name": "Supercar 05 - Cyberpunk",
    "prompt": "(cyberpunk neon noir, electric cyan and hot magenta night lighting:1.32), (one adult woman standing on the right, beautiful face, full body from head to heels:1.27), (one full-size futuristic high-tech supercar parked on the left:1.12), wide shot, both fully in frame, open pavement between them, car roof level with her waist.\n\nShe fills 80 percent of the frame height, facing the viewer. Elegant futuristic pantsuit, (opaque fitted jacket fastened to the throat, high collar, fully covered chest:1.20), metallic trim, slim trousers, strappy high heels. The car sits slightly farther back, front three-quarter view, {metallic crimson red|pearl white|metallic sapphire blue|metallic emerald green|champagne gold|metallic titanium silver|glossy obsidian black|metallic orange|metallic violet|sunflower yellow} paint, Lamborghini angles blended with Ferrari curves, carbon fiber intakes, thin LED strips and forged wheels. Level view, heels and tires grounded on the same plaza.\n\nA rain-slick megacity at blue hour. Stacked neon towers and an elevated monorail cut across a violet sky. Cyan light traces her suit, magenta bars reflect across the hood and wet pavement. Her face catches soft white light.",
    "negative_prompt": "daylight, golden sunshine, pastel sky, neutral lighting, gray palette, heavy fog, blown neon, empty scene, crowd, duplicates, close-up, cropped head, cut-off feet, cropped bumper, merge, merged body, merged car, woman fused with car, overlapping silhouettes, leaning on the hood, miniature, fisheye, forced perspective, distorted wheels, bad anatomy, bad figure, bad body fit, bad scale, bad position, bad foot, bad feet, bad high heels, extra limbs, cleavage, low neckline, plunging neckline, exposed chest, open jacket, exposed midriff, skirt, blur, text, watermark"
  }
];

const originalPrompts = new WeakMap();

// The installed catalogue owns the example menu. Never migrate a saved graph in place.
function exampleStyles() { return DEFAULT_STYLES; }

// Length and FNV-1a of previously bundled name, positive and negative text.
// Match entries individually so edited copies and additions stay available.
const shippedRows = new Set(["1440-c7332ae", "1449-9302aebc", "1460-3036779f", "1485-6f3e10f6", "1490-9324df6a", "1497-e77a6d03", "1509-48bf857a", "1511-3698055", "1514-47811a54", "1518-210fc8d9", "1522-152396e4", "1522-c5486e02", "1524-ebe419f9", "1533-cc798110", "1534-251bd2e2", "1536-8444d2ca", "1540-4042781c", "1545-1171ab8b", "1546-ee2e7d0", "1554-3afcf661", "1555-a7bba5d", "1556-c5c4bfb9", "1558-58c70ec6", "1560-139bf966", "1561-8d3574fd", "1569-ea3703ab", "1570-78aa0bf6", "1571-7ab3c1e8", "1575-addaf4cb", "1577-8fd02f5a", "1582-59448267", "1583-8fd5b192", "1584-ff716d70", "1585-3d4e899e", "1591-daa11f64", "1591-f7b19995", "1593-187c72bd", "1596-89fe0989", "1598-c4c4b3f8", "1605-2889c603", "1607-1c97200b", "1623-66931771", "1650-d903332a", "1761-6eb825a6", "1779-2640969c", "1787-3a5bec35", "1793-eb2d2c74", "1798-1c3f4c2a", "1809-f584f98d"]);
const knownRows = new WeakMap();
function workflowStyles() {
  const rows=context?.graph?.extra?.visual_finisher_styles ?? context?.workflow?.extra?.visual_finisher_styles;
  if (!Array.isArray(rows) || rows===DEFAULT_STYLES) return [];
  return rows.filter(row=>{
    if (!row || ![row.name,row.prompt,row.negative_prompt].every(v=>typeof v==="string" && v.trim())) return false;
    const {name,prompt,negative_prompt:negative}=row;
    const prev=knownRows.get(row);
    if(prev && prev.name===name && prev.prompt===prompt && prev.negative===negative) return prev.keep;
    const text=[name,prompt,negative].join("\0");
    let hash=2166136261;
    for(let i=0;i<text.length;i++) hash=Math.imul(hash^text.charCodeAt(i),16777619);
    const keep=!shippedRows.has(text.length+"-"+(hash>>>0).toString(16)) &&
      !DEFAULT_STYLES.some(r=>r.name===name && r.prompt===prompt && r.negative_prompt===negative);
    knownRows.set(row,{name,prompt,negative,keep});
    return keep;
  });
}

// A stale or incomplete graph can disable editing but must not change the toolbar layout.
function styleFields(forEditor = false) {
  if (!context?.parameterSources?.baseSampler || !context.graph ||
      context.graph !== graph() || context.workflowKey !== workflowKey()) return null;
  const { prompt, parameterSources } = context;
  const source = link => Array.isArray(link) && link[1] === 0 ? prompt[link[0]] : null;
  const sampler = prompt[parameterSources.baseSampler];
  const fields = [];
  for (const side of ["positive", "negative"]) {
    const clip = source(sampler?.inputs?.[side]);
    if (clip?.class_type !== "CLIPTextEncode") return null;
    const text = clip.inputs?.text;
    const stage = source(text);
    // Update both routes without changing either Dynamic Prompts switch.
    const dual = stage?.class_type === "RestoreStudioTextStage" && stage.inputs?.stage === "dynamic";
    const inline = forEditor && typeof text === "string";
    const branches = dual ? [stage.inputs.on_false, stage.inputs.on_true] : [inline ? sampler.inputs[side] : text];
    const dynamicOn = forEditor && dual && (graphSwitch({id:text[0],field:"enabled"})?.widget.value ?? stage.inputs.enabled);
    if (forEditor && dual && typeof dynamicOn !== "boolean") return null;
    for (const [index, link] of branches.entries()) {
      const record = source(link);
      const dynamic = index === 1 || (forEditor && !dual && record?.class_type === "DPRandomGenerator");
      const type = inline ? "CLIPTextEncode" : dynamic ? "DPRandomGenerator" :
        forEditor && record?.class_type === "PrimitiveString" ? "PrimitiveString" : "PrimitiveStringMultiline";
      if (record?.class_type !== type) return null;
      const node = outputNode(context.graph, link[0]);
      const field = dynamic || inline ? "text" : "value";
      const widget = node?.widgets?.find(item => item.name === field);
      if (!node || (node.mode ?? 0) !== 0 || (node.comfyClass ?? node.type) !== type ||
          typeof widget?.value !== "string" || typeof record.inputs?.[field] !== "string" ||
          node.inputs?.some(slot => slot.name === field && slot.link != null) ||
          fields.some(item => item.widget === widget)) return null;
      fields.push({ node, widget, field, inputs: record.inputs, key: side === "positive" ? "prompt" : "negative_prompt",
        ...(forEditor ? { dynamic, active:!dual || dynamic === dynamicOn } : {}) });
    }
  }
  return fields;
}

// A draft is tied to the selected sampler, output and source widgets.
// The two sides may have different Dynamic Prompts switch positions.
function mainPromptSources() {
  const fields = styleFields(true);
  if (!fields || !context.target) return null;
  const sides = [];
  for (const key of ["prompt", "negative_prompt"]) {
    const all = fields.filter(f => f.key === key);
    const active = all.find(f => f.active);
    if (!active) return null;
    const original = active.widget.value;
    const targets = all.filter(f => f.widget.value === original);
    const badge = targets.length === 2 ? 395 : active.dynamic ? 394 : 393;
    sides.push({ original, targets, badge });
  }
  return { graph: context.graph, workflow: context.workflowKey, output: context.target.id,
    sampler: context.parameterSources.baseSampler, sides };
}

function sameMainSources(a, b) {
  return a && b && a.graph === b.graph && a.workflow === b.workflow && a.output === b.output &&
    a.sampler === b.sampler && a.sides.every(({ original, targets, badge }, i) => {
      const side = b.sides[i];
      return original === side.original && badge === side.badge && targets.length === side.targets.length &&
        targets.every((f, j) => f.widget === side.targets[j].widget && f.node === side.targets[j].node);
    });
}

function mainDraftChanged(editor) {
  return !!editor?.source && editor.inputs.some((input, i) => input.value !== editor.initial[i]);
}

// Drafts are local to this browser and are never applied automatically.
// Require both a stable workflow key and the original text before restoring.
function mainDraftKey(source) {
  const path = source.workflow?.path;
  const id = context.workflow?.id || source.graph?.id;
  if (!path && !id) return null;
  const routes = source.sides.map(s => s.targets.map(f => [f.node.id,f.field]));
  return "VisualFinisher.PromptDraft.1." + JSON.stringify([path || "",id || "",source.output,source.sampler,routes]);
}

function restoreMainDraft(e) {
  e.key = mainDraftKey(e.source);
  e.stored = null;
  e.local = false;
  if (!e.key) return;
  try {
    const raw = localStorage.getItem(e.key);
    if (!raw) return;
    const entry = JSON.parse(raw);
    if (entry?.version !== 1 || !Array.isArray(entry.text) || entry.text.length !== 2 ||
        !entry.text.every(v => typeof v === "string") || JSON.stringify(entry.original) !== JSON.stringify(e.initial)) return;
    e.inputs.forEach((field,i) => field.value = entry.text[i]);
    e.stored = raw;
    e.local = true;
  } catch { /* A damaged draft cannot replace the current workflow. */ }
}

function storeMainDraft(e, clear = false) {
  e.local = false;
  if (!e.key) return;
  try {
    const prior = localStorage.getItem(e.key);
    // A different tab may have written a newer draft while this editor was open.
    if (prior !== e.stored) return;
    if (clear || !mainDraftChanged(e)) {
      if (prior !== null) localStorage.removeItem(e.key);
      e.stored = null;
    } else {
      const text = e.inputs.map(f => f.value);
      const raw = JSON.stringify({version:1, original:e.initial, text});
      localStorage.setItem(e.key,raw);
      e.stored = raw;
      e.local = true;
    }
  } catch { /* Keep the editable text in memory and offer the file buttons. */ }
}

const PROMPT_FORMAT = "visual-finisher-prompts-v1";
function saveMainFile() {
  const [positive, negative] = ui.mainEditor.inputs.map(field => field.value);
  const json = JSON.stringify({format:PROMPT_FORMAT, positive, negative}, null, 2);
  const stamp = new Date().toISOString().replace(/[:.]/g,"-");
  const url = URL.createObjectURL(new Blob([json], {type:"application/json;charset=utf-8"}));
  const link = element("a", {href:url, download:"Visual-Finisher-Prompts-"+stamp+".json"});
  dialog.append(link);
  try { link.click(); } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
}

async function loadMainFile(file) {
  const e = ui.mainEditor;
  if (!file || e.panel.hidden || e.load.disabled) return;
  const source = e.source;
  const previous = e.inputs.map(f => f.value);
  let pair;
  try {
    pair = JSON.parse((await file.text()).replace(/^\uFEFF/,""));
    if(pair?.format===STYLE_FORMAT && pair.styles?.length===1){
      pair={format:PROMPT_FORMAT,positive:pair.styles[0].prompt,negative:pair.styles[0].negative_prompt};
    }
    if (pair?.format !== PROMPT_FORMAT || typeof pair.positive !== "string" ||
        typeof pair.negative !== "string") throw new Error();
  } catch { throw new Error(t(405)); }
  if (e.panel.hidden || e.source !== source || e.load.disabled || connecting || preflighting || connectionBusy() ||
      !sameMainSources(source,mainPromptSources()) || e.inputs.some((f,i) => f.value !== previous[i])) return;
  if (mainDraftChanged(e) && !window.confirm(t(406))) return;
  e.inputs[0].value = pair.positive;
  e.inputs[1].value = pair.negative;
  e.inputs.forEach(input => input.scrollTop = 0);
  storeMainDraft(e);
  refreshMainEditor(false);
  e.sizing.refit();
}

function refreshMainEditor(locked) {
  const e = ui?.mainEditor;
  if (!e) return;
  let dirty = mainDraftChanged(e);
  const current = mainPromptSources();
  e.toggle.disabled = e.panel.hidden && !dirty && (locked || !current);
  e.toggle.title = t(!current && !dirty ? 399 : dirty ? 400 : 388);
  e.toggle.dataset.dirty = String(dirty);
  if (e.panel.hidden) return;
  const same = sameMainSources(e.source, current);
  if (!dirty && current && !same) {
    e.source = current;
    e.initial = e.inputs.map((input, i) => {
      input.value = current.sides[i].original;
      input.scrollTop = 0;
      return input.value; // Textareas normalize CRLF. Do not rewrite untouched text.
    });
    restoreMainDraft(e);
    dirty = mainDraftChanged(e);
    e.toggle.dataset.dirty = String(dirty);
    e.sizing.refit();
  }
  const conflict = dirty && !sameMainSources(e.source,current);
  e.inputs.forEach((input, i) => {
    input.readOnly = locked || conflict || !current;
    const badge = e.source?.sides[i].badge;
    e.badges[i].textContent = badge ? t(badge) : "";
  });
  e.note.textContent = conflict ? t(396) : !current ? t(399) : dirty ? t(e.local ? 403 : 404) : "";
  e.note.dataset.conflict = String(conflict || !current);
  e.apply.disabled = locked || !dirty || conflict;
  e.load.disabled = locked || conflict || !current;
  e.save.disabled = !e.source;
}

function showMainEditor(visible, discard = false) {
  const e = ui.mainEditor;
  if (discard && e.source) storeMainDraft(e,true);
  if (discard || !mainDraftChanged(e)) e.source = null;
  e.panel.hidden = !visible;
  e.toggle.setAttribute("aria-expanded", String(visible));
  e.toggle.setAttribute("aria-pressed", String(visible));
  refreshMainEditor(connecting || preflighting || connectionBusy());
  if (visible) {
    e.sizing.refit();
    e.inputs[0].focus({preventScroll:true});
  } else {
    e.toggle.focus({preventScroll:true});
  }
}

function pendingMainPrompts() {
  if (!mainDraftChanged(ui?.mainEditor)) return false;
  if (inspect) toggleInspect(false);
  showMainEditor(true);
  showStatus(t(397), true);
  return true;
}

function applyMainPrompts() {
  const e = ui.mainEditor;
  if (e.panel.hidden || !mainDraftChanged(e) || connecting || preflighting || connectionBusy()) return;
  const current = mainPromptSources();
  if (!sameMainSources(e.source, current)) {
    refreshMainEditor(false);
    return showStatus(t(396), true);
  }
  const shared = sharedInputs(context.prompt, current.output);
  const changes = [];
  current.sides.forEach(({ targets }, i) => {
    const value = e.inputs[i].value;
    if (value === e.initial[i]) return;
    for (const f of targets) {
      if (shared.has(String(f.node.id))) throw new Error(t(60));
      changes.push({ ...f, value, previous:f.widget.value, previousInput:f.inputs[f.field] });
    }
  });
  withCanvasUndo(() => {
    try {
      writeGraphWidgets(changes);
      if (changes.some(f => f.widget.value !== f.value)) throw new Error(t(396));
    } catch (error) {
      for (const f of changes) {
        f.widget.value = f.previous;
        f.inputs[f.field] = f.previousInput;
      }
      throw error;
    }
  });
  showMainEditor(false, true);
  renderStyles(false);
  showStatus(t(398));
}

function makeMainEditor(checkpoint) {
  const inputs = [], badges = [];
  const toggle = button(vl(388), watch(() => showMainEditor(panel.hidden)), {
    className:"rs-primary rs-accent vf-edit-prompts", "aria-controls":"vf-main-editor",
    "aria-expanded":"false", "aria-pressed":"false", disabled:true,
  });
  const launch = element("div", {className:"rs-run-actions vf-edit-launch"}, toggle);
  checkpoint.insertBefore(launch, checkpoint.firstElementChild);
  const note = element("span", {className:"vf-edit-status", role:"status"});
  const cancel = button(vl(389), () => showMainEditor(false, true));
  const apply = button(vl(390), watch(applyMainPrompts), {className:"rs-primary", disabled:true});
  const file = element("input", {type:"file", accept:".json,application/json", hidden:true});
  const load = button(vl(401), () => file.click());
  const save = button(vl(402), watch(()=>shelfBusy ? undefined : shelf ? showFixedSave() : saveMainFile()));
  on(file, "change", watch(() => {
    const selected = file.files?.[0];
    file.value = "";
    return loadMainFile(selected);
  }));
  const {add,user,home}=ui.shelfUI;
  const fileActions = element("footer", {className:"vf-file-actions"}, file, load, save, add, user, note);
  const footer = element("footer", {className:"vf-apply-actions"}, home, cancel, apply);
  const cards = [391,392].map((id,i) => {
    const badge = element("small");
    const input = element("textarea", {id:"vf-main-"+i, spellcheck:false, rows:4,
      autocomplete:"off", "aria-label":vl(id), "aria-describedby":"vf-route-"+i});
    badge.id = "vf-route-"+i;
    badges.push(badge);
    inputs.push(input);
    on(input,"input",() => {
      const e = ui.mainEditor, dirty = mainDraftChanged(e);
      if (!input.readOnly) {
        storeMainDraft(e);
        e.toggle.dataset.dirty = String(dirty);
        e.toggle.title = t(dirty ? 400 : 388);
        e.apply.disabled = !dirty;
        e.note.textContent = dirty ? t(e.local ? 403 : 404) : "";
      }
    });
    const heading = element("label", {htmlFor:"vf-main-"+i},
      element("strong",{text:vl(id)}), badge);
    return element("section",{className:"vf-main-card"},heading,input,i ? footer : fileActions);
  });
  const panel = element("div", {className:"vf-main-editor", id:"vf-main-editor", hidden:true,
    role:"group", "aria-label":vl(388)}, ...cards);
  on(panel, "keydown", event => {
    event.stopPropagation();
    if (event.isComposing) return;
    if (event.key === "Escape") {
      event.preventDefault();
      showMainEditor(false);
    } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
      event.preventDefault();
      if (!save.disabled) save.click();
    } else if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      if (!apply.disabled) apply.click();
    }
  });
  on(panel, "keyup", event => event.stopPropagation());
  const sizing = watchPromptSizes(panel, inputs, true);
  ui.mainEditor = {panel, toggle, inputs, badges, note, apply, cancel, load, save, file, sizing, source:null};
  return panel;
}

function styleBackup(fields) {
  const saved = originalPrompts.get(fields[0].node);
  if (!saved) return null;
  if (saved.workflow === context.workflowKey && saved.widgets.length === fields.length &&
      fields.every(({ widget }, i) => saved.widgets[i] === widget && saved.applied[i] === widget.value)) return saved;
  // Never restore a different workflow's text or undo an intervening canvas edit.
  originalPrompts.delete(fields[0].node);
  return null;
}

// Style files live outside the installation. Only an explicit style selection
// changes the canvas. Saving a file, browsing, and switching collections do not.
const STYLE_FORMAT = "visual-finisher-styles-v1";
const STYLE_HOME = "ComfyUI/user/default/Visual-Finisher/styles/";
let shelf = null, shelfBusy = false;
function homeText() {
  const path = shelf?.defaultPath?.replaceAll("\\","/");
  return !path || path.endsWith("/ComfyUI/user/default/Visual-Finisher/styles") ?
    STYLE_HOME : path + "/";
}
function typedPairs() {
  const editor=ui.mainEditor;
  if (!editor?.source || editor.panel.hidden) throw new Error(t(399));
  const [prompt,negative_prompt]=editor.inputs.map(input=>input.value);
  return {prompt,negative_prompt};
}
function styleNames(rows) {
  const count=new Map();
  return rows.map(({name},i)=>{
    const text=name.trim() || "#"+(i+1);
    count.set(text,(count.get(text)||0)+1);
    return count.get(text)>1 ? text+" ("+count.get(text)+")" : text;
  });
}
function nextEntry(rows, prefix) {
  const used=new Set(rows.map(r=>r.name.trim().toLowerCase()));
  let n=1;
  while (used.has(prefix.toLowerCase()+String(n).padStart(3,"0"))) n++;
  return prefix+String(n).padStart(3,"0");
}
function updatePaths() {
  if (!ui?.shelfUI) return;
  const {user,home,add,files}=ui.shelfUI;
  const userText=shelf?.userPath ? t(407)+" · "+shelf.userPath : t(407);
  user.textContent=userText;
  user.title=t(438)+" · "+userText;
  home.textContent=t(423,homeText());
  home.title=t(438)+" · "+t(423,shelf?.defaultPath || STYLE_HOME);
  add.title=[t(414),shelf?.file].filter(Boolean).join(" · ");
  files.title=[t(419),shelf?.path,shelf?.file].filter(Boolean).join(" · ");
  for(const item of [user,home,add,files]) item.disabled=shelfBusy;
}
async function styleRequest(action, extra={}) {
  if(shelfBusy) return null;
  const l=ui.shelfUI;
  shelfBusy=true;
  updatePaths();
  for(const box of [l.manager,l.fixed,l.entry]) box.setAttribute("aria-busy","true");
  try {
    const payload={action, state:shelf?.state, file:shelf?.file, revision:shelf?.revision,
      initial:t(421),title:t(action==="userSave"?407:409),...extra};
    const res=await api.fetchApi(ROUTE+"/style-library",{
      method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
    if(!res.ok) throw new Error(t(res.status===403?437:441));
    const data=await res.json();
    if(data.problem) throw new Error(t(data.problem));
    if(data.cancelled) return null;
    if(action==="browse") return data;
    shelf={...data, labels:styleNames(data.styles)};
    if(ui.stylePicker) renderStyles(Boolean(generation || job || restoring || choosingFolder || app.processingQueue));
    if(l.manager.open) renderLibrary();
    if(data.saved && dialog.open)showStatus(t(430,data.saved));
    return data;
  } finally {
    shelfBusy=false;
    for(const box of [l.manager,l.fixed,l.entry]) box.removeAttribute("aria-busy");
    updatePaths();
  }
}
async function refreshShelf(quiet=false) {
  try {
    const result=await styleRequest("list");
    if(result?.warning && !quiet) showStatus(t(result.warning),true);
    return result;
  } catch(error) {
    if(!quiet) throw error;
    shelf=null;
    renderStyles(true);
    updatePaths();
  }
}
function selectStem(input) {
  input.focus({preventScroll:true});
  input.setSelectionRange?.(0,input.value.replace(/\.json$/i,"").length);
}
function styleDialog() {
  const box=element("dialog",{className:"vf-style-dialog"});
  on(box,"keydown",e=>e.stopPropagation());
  on(box,"cancel",e=>{e.stopPropagation();if(shelfBusy)e.preventDefault()});
  dialog.append(box);
  return box;
}
function styleButton(id, fn, primary=false) {
  return button(vl(id),watch(()=>{if(!shelfBusy)return fn()}),{className:primary?"rs-primary":""});
}
const styleRow=(...kids)=>element("div",{className:"vf-style-row"},...kids);
const styleLabel=(id,control)=>element("label",{className:"vf-style-field"},element("span",{text:vl(id)}),control);
function styleTextInput(id,value=""){
  return element("input",{type:"text",value,autocomplete:"off",spellcheck:false,"aria-label":vl(id)});
}
function onEnter(input,fn) {
  on(input,"keydown",watch(event=>{
    if(event.key==="Enter" && !event.isComposing) {
      event.preventDefault();
      if(!shelfBusy)return fn();
    }
  }));
}
function askStyleName(title,fieldId,initial,accept,where="") {
  const {entry}=ui.shelfUI;
  const input=styleTextInput(fieldId,initial);
  const submit=async()=>{
    const value=input.value.trim();
    if(!value)throw new Error(t(434));
    if(await accept(value))entry.close();
  };
  onEnter(input,submit);
  entry.replaceChildren(element("h3",{text:vl(title)}),
    element("p",{text:where,hidden:!where}),styleLabel(fieldId,input),
    styleRow(styleButton(389,()=>entry.close()),styleButton(418,submit,true)));
  entry.setAttribute("aria-label",t(title));
  entry.showModal();
  selectStem(input);
}
async function showFixedSave() {
  const {fixed}=ui.shelfUI;
  if(!shelf && !await refreshShelf())return;
  const data=await styleRequest("browse");
  if(!dialog.open || ui.mainEditor.panel.hidden)return;
  const current=typedPairs();
  if(!data)return;
  if(data.state!==shelf.state)throw new Error(t(433));
  const input=styleTextInput(425,data.next);
  const list=element("select",{size:6,"aria-label":vl(420)},
    ...data.files.map((item,i)=>element("option",{text:item.name,value:String(i)})));
  list.value="";
  const selected=()=>list.value!=="" && data.files[Number(list.value)];
  const rename=styleButton(415,()=>{
    const item=selected();
    if(item)askStyleName(415,425,item.name,async name=>{
      const changed=await styleRequest("renameFile",{target:item.name,targetRevision:item.revision,name});
      if(changed)await showFixedSave();
      return !!changed;
    },data.path);
  });
  const remove=styleButton(416,async()=>{
    const item=selected();
    if(!item || !window.confirm(t(444,item.name)))return;
    if(await styleRequest("deleteFile",{target:item.name,targetRevision:item.revision}))await showFixedSave();
  });
  remove.className="vf-style-danger";
  rename.disabled=remove.disabled=true;
  on(list,"change",()=>{rename.disabled=remove.disabled=!selected()});
  const submit=async()=>{
    const done=await styleRequest("fixedSave",{...current,name:input.value.trim()});
    if(done)fixed.close();
  };
  onEnter(input,submit);
  fixed.setAttribute("aria-label",t(408));
  fixed.replaceChildren(element("h3",{text:vl(408)}),element("p",{text:t(423,homeText()),title:data.path}),
    list,styleRow(rename,remove),styleLabel(425,input),
    styleRow(styleButton(389,()=>fixed.close()),styleButton(418,submit,true)));
  if(!fixed.open)fixed.showModal();
  selectStem(input);
}
async function saveUserStyle() {
  const current=typedPairs();
  if(!shelf && !await refreshShelf())return;
  if(!dialog.open || ui.mainEditor.panel.hidden)return;
  return styleRequest("userSave",current);
}
async function addToStyles(){
  const pair=typedPairs();
  if(!shelf && !await refreshShelf())return;
  if(shelf.warning || !shelf.file || shelf.file.toLowerCase().endsWith(".csv")){
    await showLibrary();
    showStatus(t(shelf.warning || (!shelf.file?440:439)),true);
    return;
  }
  const target=shelf;
  const name=nextEntry(target.styles,target.isDefault?"Style":"UserStyle");
  askStyleName(414,426,name,async value=>{
    if(target!==shelf)throw new Error(t(433));
    const matches=target.styles.map((row,i)=>row.name.trim().toLowerCase()===value.toLowerCase()?i:-1).filter(i=>i>=0);
    if(matches.length>1)throw new Error(t(435));
    if(matches.length && !window.confirm(t(428,value)))return false;
    const done=await styleRequest(matches.length?"update":"add",{name:value,index:matches[0],...pair});
    if(done)showStatus(t(430,value));
    return !!done;
  },target.path+" / "+target.file);
}
function styleManagerRows(){
  const {search,list,use,rename,remove,update}=ui.shelfUI;
  const query=search.value.trim().toLowerCase();
  const previous=list.value;
  const options=[];
  for(const [index,text] of shelf.labels.entries()) {
    if(!text.toLowerCase().includes(query))continue;
    options.push(element("option",{text,value:String(index)}));
  }
  list.replaceChildren(...options);
  list.value=options.some(o=>o.value===previous)?previous:(options[0]?.value??"");
  const readOnly=shelf.file.toLowerCase().endsWith(".csv");
  use.disabled=!options.length || ui.stylePicker.disabled;
  rename.disabled=remove.disabled=readOnly || !options.length;
  update.disabled=rename.disabled || !ui.mainEditor?.source || ui.mainEditor.panel.hidden;
}
function renderLibrary(){
  const l=ui.shelfUI;
  if(!shelf || !l.manager.open)return;
  const {file,files,path,warning}=shelf;
  l.path.textContent=path;
  l.base.textContent=t(423,homeText());
  l.menu.replaceChildren(...files.map(value=>element("option",{text:value,value})));
  l.menu.value=file;
  l.menu.disabled=!files.length;
  l.userFolder.disabled=!shelf.userPath;
  l.copy.disabled=!file || !!warning;
  l.info.textContent=warning?t(warning):!file?t(440):file.toLowerCase().endsWith(".csv")?t(439):"";
  l.info.hidden=!l.info.textContent;
  l.manager.setAttribute("aria-label",t(442));
  if(l.source!==file+path){l.search.value="";l.list.value="";l.source=file+path}
  styleManagerRows();
}
async function showLibrary(){
  const l=ui.shelfUI;
  if(!await styleRequest("list") || !dialog.open)return;
  if(!l.manager.open)l.manager.showModal();
  renderLibrary();
  l.search.focus();
}
function makeShelfUI(){
  const manager=styleDialog(), fixed=styleDialog(), entry=styleDialog();
  const files=styleButton(419,showLibrary);
  files.className="vf-style-files";
  const home=styleButton(408,showFixedSave), user=styleButton(407,saveUserStyle);
  home.className=user.className="vf-folder-link";
  const add=styleButton(414,addToStyles);
  add.className="vf-add-style";
  const menu=element("select",{"aria-label":vl(420)});
  const list=element("select",{size:8,"aria-label":vl(426)});
  const search=element("input",{type:"search",placeholder:vl(427),"aria-label":vl(427),autocomplete:"off"});
  const path=element("p"),base=element("p",{className:"vf-style-muted"});
  const info=element("p",{className:"vf-style-info",role:"status"});
  const userFolder=styleButton(407,()=>styleRequest("user"));
  const fileEntry=(id,action,extra={})=>{
    const target=shelf;
    askStyleName(id,425,shelf.next,async name=>{
      if(shelf!==target)throw new Error(t(433));
      return styleRequest(action,{name,...extra});
    },shelf.path);
  };
  const copy=styleButton(412,()=>fileEntry(412,"copy"));
  const importer=element("input",{type:"file",hidden:true,accept:".json,.csv"});
  on(importer,"change",watch(async()=>{
    const file=importer.files?.[0], target=shelf;
    importer.value="";
    if(!file)return;
    if(file.size>32*1024*1024)throw new Error(t(436));
    const content=await file.text();
    if(shelf===target && manager.open)fileEntry(413,"import",{content,csv:/\.csv$/i.test(file.name)});
  }));
  const use=styleButton(417,()=>{
    if(list.value==="" || ui.stylePicker.disabled)return;
    manager.close();
    ui.stylePicker.value="u"+list.value;
    changeStyle(false);
  },true);
  const rename=styleButton(415,()=>{
    if(list.value==="")return;
    const index=Number(list.value), target=shelf;
    askStyleName(415,426,target.styles[index].name,name=>{
      if(target!==shelf)throw new Error(t(433));
      return styleRequest("rename",{index,name});
    },target.file);
  });
  const update=styleButton(443,()=>{
    if(list.value==="")return;
    const index=Number(list.value);
    if(window.confirm(t(428,shelf.labels[index])))return styleRequest("update",{index,...typedPairs()});
  });
  const remove=styleButton(416,()=>{
    if(list.value==="")return;
    const index=Number(list.value);
    if(window.confirm(t(429,shelf.labels[index])))return styleRequest("delete",{index});
  });
  remove.className="vf-style-danger";
  on(menu,"change",watch(async()=>{
    try{await styleRequest("open",{file:menu.value})}finally{menu.value=shelf.file}
  }));
  on(search,"input",styleManagerRows);
  on(list,"dblclick",()=>{if(!use.disabled)use.click()});
  on(manager,"close",()=>{search.value=""});
  manager.setAttribute("aria-label",t(442));
  manager.append(element("h3",{text:vl(419)}),base,element("strong",{text:vl(424)}),path,
    styleRow(styleButton(408,()=>styleRequest("default")),userFolder,styleButton(409,()=>styleRequest("choose")),
      styleButton(410,()=>refreshShelf())),
    styleLabel(420,menu),styleRow(styleButton(411,()=>fileEntry(411,"new")),copy,importer,
      styleButton(413,()=>importer.click())),info,search,list,
    styleRow(rename,remove,update,styleButton(45,()=>manager.close()),use));
  ui.shelfUI={manager,fixed,entry,files,home,user,add,menu,list,search,info,path,base,
    userFolder,copy,rename,update,remove,use};
  updatePaths();
  return files;
}


function renderStyles(locked) {
  const picker = ui.stylePicker;
  const styles = exampleStyles();
  const embedded=workflowStyles();
  const caption=style=>Object.hasOwn(VF_STYLES,style.name) ? t(VF_STYLES[style.name]) :
    vfLocale==="ko" && typeof style.name_ko==="string" ? style.name_ko : style.name;
  const names=styles.map(caption), savedNames=embedded.map(caption);
  const signature=JSON.stringify([names,savedNames,shelf?.revision,shelf?.file,vfLocale]);
  if (picker.dataset.names !== signature) {
    const options=(labels,prefix="")=>labels.map((text,i)=>element("option",{text,value:prefix+i}));
    const entries=options(names);
    const extra=[];
    if(shelf?.styles.length) extra.push(element("optgroup",{label:shelf.file},...options(shelf.labels,"u")));
    if(embedded.length) extra.push(element("optgroup",{label:t(421)},...options(savedNames,"w")));
    picker.replaceChildren(element("option",{value:"",disabled:true,text:t(126)}),
      ...(extra.length?[element("optgroup",{label:t(422)},...entries),...extra]:entries));
    picker.dataset.names = signature;
  }
  const fields = styleFields();
  const placeholder = fields ? t(126) :
    t(127);
  if (picker.firstElementChild) picker.firstElementChild.textContent = placeholder;
  const selected = fields ? styles.findIndex(style =>
    fields.every(({ widget, key }) => widget.value === style[key])) : -1;
  const custom=fields && shelf?.styles.length ? shelf.styles.findIndex(style=>
    fields.every(({widget,key})=>widget.value===style[key])) : -1;
  const saved=fields ? embedded.findIndex(style=>fields.every(({widget,key})=>widget.value===style[key])) : -1;
  picker.value = custom>=0 ? "u"+custom : saved>=0 ? "w"+saved : selected<0 ? "" : String(selected);
  if(fields && (shelf?.styles.length || embedded.length))picker.firstElementChild.textContent=t(431);
  picker.disabled = locked || app.processingQueue === true || !fields;
  ui.styleRestore.disabled = picker.disabled || !styleBackup(fields);
  refreshMainEditor(locked || connectionBusy() || preflighting);
  picker.title = fields ? t(128) :
    t(129);
}

function changeStyle(restore) {
  if (pendingMainPrompts()) return renderStyles(false);
  const locked = Boolean(generation || job || restoring || choosingFolder || app.processingQueue);
  const styles = exampleStyles();
  const fields = styleFields();
  if (locked || !fields) return renderStyles(locked);
  const saved = styleBackup(fields);
  const choice=ui.stylePicker.value;
  const style = choice.startsWith("u") ? shelf?.styles[choice.slice(1)] :
    choice.startsWith("w") ? workflowStyles()[choice.slice(1)] : styles[choice];
  if (restore ? !saved : !style) return renderStyles(false);
  const previous = fields.map(({ widget }) => widget.value);
  const values = fields.map(({ key }, i) => restore ? saved.original[i] : style[key]);
  try {
    writeGraphWidgets(fields.map((item, i) => ({ ...item, value: values[i] })));
    if (restore) originalPrompts.delete(fields[0].node);
    else originalPrompts.set(fields[0].node, {
      workflow: context.workflowKey, widgets: fields.map(item => item.widget),
      original: saved?.original ?? previous, applied: values,
    });
  } catch (error) {
    fields.forEach(({ widget, inputs, field }, i) => {
      widget.value = previous[i];
      inputs[field] = previous[i];
    });
    throw error;
  } finally {
    renderStyles(false);
  }
}

function makeStylePicker() {
  const name = vl(130);
  ui.stylePicker = element("select", { "aria-label": name, disabled: true });
  on(ui.stylePicker, "change", watch(() => changeStyle(false)));
  ui.styleRestore = button(vl(20), watch(() => changeStyle(true)), {
    title: vl(131),
    disabled: true,
  });
  ui.styleGroup = element("div", { className: "rs-style-group" },
    label(name, ui.stylePicker), makeShelfUI(), ui.styleRestore);
  return ui.styleGroup;
}

function isSamplingField(key) {
  return key === "sampler_name" || key === "scheduler";
}

// Resolve from the selected output. Never use the Refiner or a detailer as a fallback.
function samplingGroup(key) {
  const { baseSampler, hiresSampler, hasHires } = context?.parameterSources ?? {};
  const ids = hasHires ? [baseSampler, hiresSampler] : [baseSampler];
  if (ids.some(id => !id)) return null;
  const controls = ids.map(id => parameterWidget(key, { id, field: key }));
  if (controls.some(control => !control)) return null;
  const lists = controls.map(checkpointOptions);
  const choices = lists[0].filter(value => lists.every(list => list.includes(value)));
  const values = [...new Set(controls.map(control => control.widget.value))];
  return { controls, choices, values };
}

function renderSampling(key, input, locked, missing) {
  const { choices = [], values = [] } = samplingGroup(key) ?? {};
  const value = values.length === 1 && choices.includes(values[0]) ? values[0] : "";
  const caption = values.join(" / ") || "—";
  const signature = JSON.stringify([choices, value ? null : caption]);
  if (input.dataset.options !== signature) {
    const options = choices.map(item => element("option", { value: item, text: item }));
    if (!value) options.unshift(element("option", { value: "", disabled: true, text: caption }));
    input.replaceChildren(...options);
    input.dataset.options = signature;
  }
  input.value = value;
  input.disabled = locked || !choices.length;
  input.title = choices.length ? caption : String(missing);
}

function setSampling(key, input) {
  const value = input.value;
  const group = samplingGroup(key);
  if (input.disabled || generation || job || restoring || choosingFolder || connecting ||
      !group?.choices.includes(value) || group.controls.every(c => c.widget.value === value)) return;
  const previous = group.controls.map(c => ({ ...c, widgetValue: c.widget.value, stored: c.inputs[key] }));
  withCanvasUndo(() => {
    try {
      writeGraphWidgets(group.controls.map(c => ({ ...c, value })));
      if (group.controls.some(c => c.widget.value !== value)) throw new Error(t(59));
    } catch (error) {
      for (const c of previous) {
        c.widget.value = c.widgetValue;
        c.inputs[key] = c.stored;
      }
      throw error;
    }
  });
}

function renderParameterControls(locked) {
  if (!ui?.parameters) return;
  for (const [key, { input, hint, missing, integer }] of Object.entries(ui.parameters)) {
    if (isSamplingField(key)) {
      renderSampling(key, input, locked, missing);
      continue;
    }
    const control = parameterWidget(key);
    const mode = key === "seed" ? seedMode(control) : null;
    if (mode) observeCanvasSeed(control.node);
    const enabled = control && (key !== "seed" || mode);
    let reason = enabled ? "" : missing;
    if (key === "checkpoint") {
      const choices = control ? checkpointOptions(control) : [];
      const value = control?.widget.value ?? "";
      const signature = JSON.stringify([choices, choices.includes(value) ? null : value]);
      if (input.dataset.options !== signature) {
        const options = choices.map(value => element("option", { value, text: value }));
        if (!choices.includes(value)) options.unshift(element("option", {
          value, disabled: true, text: value || t(132),
        }));
        input.replaceChildren(...options);
        input.dataset.options = signature;
      }
      input.value = value;
      input.title = value;
      input.disabled = locked || !enabled || !choices.length;
      if (control && !choices.includes(value)) reason = t(132) + " · ComfyUI/models/checkpoints/";
    } else {
      const { min, max, step } = numericParameterRange(control);
      input.disabled = locked || !enabled;
      input.min = min ?? "";
      input.max = max ?? "";
      input.step = step ?? (integer ? 1 : "any");
      if (input.disabled || document.activeElement !== input) input.value = control?.widget.value ?? "";
    }
    if (key === "seed") {
      ui.randomSeed.disabled = input.disabled;
      ui.randomSeed.checked = !mode || mode.widget.value === "randomize";
      ui.randomSeed.indeterminate = Boolean(mode && !["fixed", "randomize"].includes(mode.widget.value));
      if (ui.randomSeed.indeterminate) {
        reason = t(133, mode.widget.value);
      }
    }
    if (hint && key !== "width") hint.textContent = reason;
  }
  renderResolutionControls(locked);
  renderStyles(locked);
}

function setParameter(key) {
  const { input, integer } = ui.parameters[key];
  if (isSamplingField(key)) {
    try { setSampling(key, input); } finally { renderGenerationControls(); }
    return;
  }
  const control = parameterWidget(key);
  if (!generation && !job && !restoring && !choosingFolder && control && !input.disabled) {
    if (key === "checkpoint") {
      if (input.value !== control.widget.value && checkpointOptions(control).includes(input.value)) {
        withCanvasUndo(() => writeGraphWidgets([{ ...control, value: input.value }]));
      }
    } else if (input.value !== "" && input.validity.valid) {
      const value = input.valueAsNumber;
      if (integer ? Number.isSafeInteger(value) : Number.isFinite(value)) {
        const changes = [{ ...control, value }];
        const mode = key === "seed" ? seedMode(control) : null;
        if (mode) changes.unshift({ ...mode, value: "fixed" });
        writeGraphWidgets(changes);
      }
    }
    input.value = control.widget.value;
  }
  renderGenerationControls();
}

function setRandomSeed() {
  const seed = parameterWidget("seed");
  const control = seedMode(seed);
  if (!ui.randomSeed.disabled && control && !generation && !job && !restoring && !choosingFolder) {
    const changes = [];
    if (ui.randomSeed.checked && control.widget.value !== "randomize") {
      // Write the seed first. The canvas observer treats an edited seed as fixed.
      const draw = randomSeedValue();
      const value = draw && draw !== seed.widget.value ? draw : seed.widget.value === 1 ? 2 : 1;
      changes.push({ ...seed, value });
    }
    changes.push({ ...control, value: ui.randomSeed.checked ? "randomize" : "fixed" });
    writeGraphWidgets(changes);
  }
  renderGenerationControls();
}

const extensionNames = {
  FaceDetailer: "ComfyUI Impact Pack", FaceDetailerPipe: "ComfyUI Impact Pack",
  DetailerForEach: "ComfyUI Impact Pack", DetailerForEachPipe: "ComfyUI Impact Pack",
  UltralyticsDetectorProvider: "ComfyUI Impact Subpack", DPRandomGenerator: "Dynamic Prompts",
  UltimateSDUpscale: "Ultimate SD Upscale", UltimateSDUpscaleNoUpscale: "Ultimate SD Upscale",
};
const modelFolders = {
  UltralyticsDetectorProvider: "ultralytics/bbox/", UpscaleModelLoader: "upscale_models/",
  CheckpointLoaderSimple: "checkpoints/", CheckpointLoader: "checkpoints/", VAELoader: "vae/",
  LoraLoader: "loras/", LoraLoaderModelOnly: "loras/", UNETLoader: "diffusion_models/",
  CLIPLoader: "text_encoders/", DualCLIPLoader: "text_encoders/",
};

function installationHint(missing) {
  const names = [...new Set(missing.map(type => extensionNames[type] ? extensionNames[type] + " (" + type + ")" : type))].join(", ");
  if (!missing.some(type => extensionNames[type])) return t(134) + " · " + names;
  return names + " · " + t(135);
}

function detectorHint(value) {
  const file=String(value||"face_yolov8m.pt").replaceAll("\\","/");
  return t(136,
    "ComfyUI/models/ultralytics/" + (file.startsWith("segm/")||file.startsWith("bbox/")?file:"bbox/"+file)) + " · " +
    t(137);
}

function modelHint(type, value = "") {
  const folder = type === "UltralyticsDetectorProvider" && /^segm[\\/]/.test(value)
    ? "ultralytics/segm/" : modelFolders[type] || "";
  const name = value || (type === "UltralyticsDetectorProvider" ? "face_yolov8m.pt" :
    type === "UpscaleModelLoader" ? t(138) : type);
  return name + " · ComfyUI/models/" + folder;
}

function modelOptions(info, type, field = "model_name") {
  const input = info?.[type]?.input;
  const def = input?.required?.[field] ?? input?.optional?.[field];
  const values = Array.isArray(def?.[0]) ? def[0] : def?.[1]?.options;
  return Array.isArray(values) ? values.filter(name => typeof name === "string" && name.trim()) : [];
}

function connectionNeeds(key, info, reuse = false) {
  if (reuse) return { missing: [], model: null, options: [] };
  const required = {
    detailer: ["FaceDetailer", "UltralyticsDetectorProvider"], dynamic: ["DPRandomGenerator"],
    ultimate: [info?.UltimateSDUpscaleNoUpscale && !info.UltimateSDUpscale
      ? "UltimateSDUpscaleNoUpscale" : "UltimateSDUpscale"],
    freeu: ["FreeU_V2"], baseFreeU: ["FreeU_V2"], hires: ["ImageScaleBy", "KSampler"], refiner: ["KSampler"],
  }[key] ?? [];
  const missing = required.filter(type => !info?.[type]);
  const model = key === "detailer" ? "UltralyticsDetectorProvider" :
    required.includes("UltimateSDUpscale") ? "UpscaleModelLoader" : null;
  const options = model ? modelOptions(info, model) : [];
  const preferred = key === "detailer" ? options.find(name => /^bbox[\\/]face_yolov8m\.pt$/i.test(name)) :
    options.length === 1 ? options[0] : undefined;
  return { missing, model, options, preferred };
}

function connectionBusy() {
  return Boolean(job || generation || restoring || choosingFolder || toolbarBusy || app.processingQueue || reconnecting);
}

// Group every wire, node and setting into one native undo/redo entry. Keep the
// entire edit synchronous so queue submissions and other tabs cannot interleave.
function applyConnection(g, patch, original) {
  const fail = field => {
    throw new Error(t(139, field));
  };
  if (!g?.serialize || !g.configure) fail("LiteGraph");
  const nodes = new Map();
  const wires = [];
  const values = [];
  function get(id) {
    if (!nodes.has(id)) {
      const node = outputNode(g, id);
      if (!node || (node.mode ?? 0) !== 0 || (node.comfyClass ?? node.type) !== original[id]?.class_type) fail("#" + id);
      nodes.set(id, node);
    }
    return nodes.get(id);
  }
  function setting(node, field, value, added) {
    const widget = node.widgets?.find(item => item.name === field);
    if (!widget || node.inputs?.some(slot => slot.name === field && slot.link != null)) fail(node.type + "." + field);
    const options = widget.options?.values;
    if (Array.isArray(options) && !options.includes(value)) fail(node.type + "." + field);
    values.push({ node, widget, value });
    if (field === "seed" && added) {
      const mode = seedMode({ node, widget });
      if (!mode) fail(node.type + ".control_after_generate");
      values.push({ ...mode, value: "randomize" });
    }
  }
  for (const [id, type] of patch.added) {
    const node = globalThis.LiteGraph?.createNode(type, undefined, { targetGraph: g });
    if (!node) fail(type);
    if (patch.titles?.has(id)) node.title = patch.titles.get(id);
    nodes.set(id, node);
  }
  for (const [id, fields] of patch.edits) {
    const dest = get(id);
    for (const [name, value] of fields) {
      if (!Array.isArray(value)) {
        setting(dest, name, value, patch.added.has(id));
        continue;
      }
      const src = get(value[0]);
      const slot = value[1];
      const index = dest.inputs?.findIndex(input => input.name === name) ?? -1;
      if (index < 0 || !src.outputs?.[slot]) fail(dest.type + "." + name);
      const input = dest.inputs[index];
      if (!patch.added.has(id)) {
        // A bypassed node or reroute can make API links differ from the editable graph.
        const old = original[id].inputs[name];
        const link = dest.getInputLink(index);
        if (Array.isArray(old) ? String(link?.origin_id) !== old[0] || link?.origin_slot !== old[1] :
          input.link != null) fail(dest.type + "." + name);
      }
      wires.push({ src, slot, dest, index });
    }
  }
  const snapshot = structuredClone(g.serialize());
  let left = 0;
  for (const node of snapshot.nodes) left = Math.max(left, (node.pos?.[0] ?? 0) + (node.size?.[0] ?? 300) + 100);
  // Keep any auxiliary nodes outside explicitly positioned detailer groups.
  for (const [x,,w] of patch.boxes?.values() ?? []) left = Math.max(left, x+w+95);
  const firstEdit = Object.keys(original).find(id => patch.edits.has(id));
  const top = firstEdit ? outputNode(g, firstEdit)?.pos?.[1] ?? 0 : 0;
  let y = top, width = 0;
  const canvas = app.canvas;
  withCanvasUndo(() => {
    g.beforeChange?.();
    try {
      for (const [id] of patch.added) {
        const node = get(id);
        if (y > top + 1100) { left += width + 100; width = 0; y = top; }
        const box = patch.boxes?.get(id);
        node.pos = box ? box.slice(0,2) : [left, y];
        if (box) node.setSize?.([box[2], Math.max(box[3],node.size?.[1]||0)]);
        g.add(node);
        if (outputNode(g, node.id) !== node) fail(node.type);
        width = Math.max(width, node.size?.[0] ?? 320);
        y += (node.size?.[1] ?? 300) + 100;
      }
      for (const { node, widget, value } of values) {
        const old = widget.value;
        widget.value = value;
        widget.callback?.(value, canvas, node, canvas?.graph_mouse);
        node.onWidgetChanged?.(widget.name, value, old, widget);
        if (widget.value !== value) fail(node.type + "." + widget.name);
      }
      for (const { src, slot, dest, index } of wires) {
        src.connect(slot, dest, index);
        const link = dest.getInputLink(index);
        if (String(link?.origin_id) !== String(src.id) || link?.origin_slot !== slot) fail(dest.type);
      }
      g.incrementVersion?.();
      g.setDirtyCanvas?.(true, true);
    } catch (error) {
      g.configure(snapshot);
      throw error;
    } finally {
      g.afterChange?.();
    }
  });
}

async function connectFeature(key, selection, replacement) {
  const current = context;
  const g = current?.graph;
  const id = current?.target?.id;
  if (!id || !g || connecting || connectionBusy() || g !== graph() || current.workflowKey !== workflowKey()) return;
  connecting = true;
  try {
    renderControls();
    const info = await request("/object_info");
    if (!dialog?.open || g !== graph() || current.workflowKey !== workflowKey() || connectionBusy()) return;
    const revision = g._version;
    const snapshot = await app.graphToPrompt(g);
    if (!dialog?.open || current !== context || g !== graph() || current.workflowKey !== workflowKey() ||
        connectionBusy() || ui.target.value !== id || revision !== g._version) return;
    objectInfo = info;
    const prompt = snapshot.output;
    let patch;
    if (replacement) {
      const { id: modelId, field, value } = replacement;
      const record = prompt[modelId];
      const target = discover(prompt).find(item => item.id === id);
      const candidates = featureStates(prompt, target, info).find(item => item.key === key)?.switches;
      if (!record || !selection || record.inputs[field] !== value ||
          !candidates?.some(item => item.missingModel?.id === modelId && item.missingModel.field === field) ||
          !modelOptions(info, record.class_type, field).includes(selection)) return;
      if (sharedInputs(prompt, id).has(modelId)) {
        throw new Error(t(140));
      }
      patch = { added: new Map(), edits: new Map([[modelId, new Map([[field, selection]])]]) };
    } else {
      patch = planConnection(prompt, id, key, info, selection);
      if (key === "detailer" && info.RestoreStudioDetailSwitch && info.RestoreStudioDetailPrompt &&
          [...patch.added.values()].includes("FaceDetailer")) expandDetails(g,prompt,id,patch,info);
    }
    applyConnection(g, patch, prompt);
    delete outputSnapshot(g, id).offSwitches;
    showStatus(t(141));
  } finally {
    connecting = false;
    ui.features.dataset.signature = "";
    if (dialog?.open) await refreshWorkflow();
  }
}


function baseFreeUControl() {
  const id = context?.baseFreeUId;
  return id ? graphSwitch({ id, field: "enabled" }) : null;
}

function updateBaseFreeU() {
  if (connecting || connectionBusy()) return;
  const control = baseFreeUControl();
  if (!control && ui.baseFreeU.checked) return connectFeature("baseFreeU");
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
    const name = key === "freeu" ? t(142) : FEATURES[key].label;
    const rows = (multiple || direct) && switches.length
      ? switches.map(toggle => ({
        ...toggle, key, toggle,
        name: switches.some(other => other !== toggle && other.name === toggle.name)
          ? `${toggle.name} (#${toggle.id})` : toggle.name,
      })) : [{ ...feature, ...direct, name, toggle: switches[0] }];
    if (direct && switches.length) rows.push({
      key, ...direct, name: t(143),
    });
    return rows;
  });
}

function renderControls() {
  if (!ui) return;
  renderGenerationControls();
  const baseFreeU = baseFreeUControl();
  const processingLocked = connecting || connectionBusy();
  const canAddBase = Boolean(context?.parameterSources?.baseSampler && !context.target?.legacy && objectInfo?.FreeU_V2);
  ui.baseGeneration.hidden = !baseFreeU && !canAddBase;
  ui.baseFreeU.checked = baseFreeU?.widget.value === true;
  ui.baseFreeU.disabled = processingLocked || (!baseFreeU && !canAddBase);
  const states = canvasFeatureStates();
  const rows = lockedFeatures(featureRows(states),context);
  const editable = rows.map(({ toggle }) => Boolean(toggle && graphSwitch(toggle)));
  const requirements = rows.map(row => !row.toggle && ["connect", "install"].includes(row.state)
    ? connectionNeeds(row.key, objectInfo, row.reuse) : null);
  const signature = JSON.stringify([context?.target, rows, requirements, editable, processingLocked,
    rows.map(row => row.missingModel && modelOptions(objectInfo, context.prompt[row.missingModel.id].class_type, row.missingModel.field))]);
  if (ui.features.dataset.signature !== signature) {
    ui.features.dataset.signature = signature;
    const renderedGraph = context?.graph;
    const renderedTarget = context?.target?.id;
    const renderedWorkflow = context?.workflowKey;
    const fresh = () => !connecting && !connectionBusy() && context?.graph === renderedGraph &&
      context?.target?.id === renderedTarget && renderedGraph === graph() && renderedWorkflow === workflowKey();
    ui.features.replaceChildren(...rows.map(({ key, name, state, missingModel, missingNodes, enabled, toggle, inUse }, index) => {
      const needs = requirements[index];
      const auto = Boolean(needs && objectInfo && context?.target && !context.target.legacy && !context.target.reason);
      const absent = needs?.missing.length ? needs.missing : missingNodes ?? [];
      const canConnect = auto && !absent.length;
      const checkbox = element("input", {
        type: "checkbox", checked: enabled,
        disabled: processingLocked || !(canConnect || (editable[index] && (state === "ready" || enabled))),
      });
      const shortName = ui.detailPanel && key === "dynamic" && /positive|negative|긍정|부정/i.test(name)
        ? (/negative|부정/i.test(name) ? t(144) : t(145)) : name;
      const row = element("div", { className: "rs-feature", title:name }, label(shortName, checkbox));
      if (ui.detailPanel && shortName !== name && !rows.slice(0,index).some(r=>r.key==="dynamic"))
        row.prepend(element("h2",{text:t(146)}));
      if (shortName !== name) row.title = name + " · " + t(147);
      const hint = text => row.append(element("small", { text }));
      let picker;
      on(checkbox, "change", watch(() => {
        if (!fresh()) return;
        if (canConnect && checkbox.checked) return connectFeature(key, picker?.value);
        if (!toggle) return;
        const updated = canvasFeatureStates().find(feature => feature.key === key)?.switches.find(branch => branch.id === toggle.id);
        const control = updated && graphSwitch(updated);
        if (control && (!checkbox.checked || updated.state === "ready")) {
          writeGraphWidgets([{ ...control, value: checkbox.checked }]);
        }
        checkbox.checked = control?.widget.value === true;
        renderControls();
      }));
      const type = missingModel ? context?.prompt[missingModel.id]?.class_type : needs?.model;
      if (state === "locked") {
        const message = rows[index].missingFile
          ? detectorHint(rows[index].missingFile) : installationHint(absent);
        hint(message);
        row.title=message;
        row.tabIndex=0;
        row.setAttribute("aria-disabled","true");
        on(row,"click",()=>showStatus(message,true));
        on(row,"keydown",event=>{
          if(event.key==="Enter" || event.key===" ") {event.preventDefault();showStatus(message,true);}
        });
      } else if (absent.length || state === "install") {
        hint(installationHint(absent.length ? absent : FEATURES[key].nodes));
      } else if (type && (canConnect || missingModel)) {
        const options = missingModel ? modelOptions(objectInfo, type, missingModel.field) : needs.options;
        const preferred = needs?.preferred;
        if (missingModel || !options.length || (key === "detailer" && !preferred)) {
          hint(modelHint(type, missingModel?.value));
        }
        if (options.length) {
          const select = t(148);
          picker = element("select", { "aria-label": name + " · " + select, disabled: processingLocked });
          if (!preferred) picker.append(element("option", { text: select, value: "", disabled: true }));
          picker.append(...options.map(value => element("option", { value, text: value })));
          picker.value = preferred || "";
          picker.title = picker.value || select;
          on(picker, "change", watch(() => {
            if (!fresh() || !picker.value) return;
            if (missingModel) return connectFeature(key, picker.value, missingModel);
            picker.title = picker.value;
            checkbox.disabled = false;
          }));
          row.append(picker);
        }
        if (canConnect && !preferred) checkbox.disabled = true;
        if (canConnect && options.length) hint(t(149));
      } else if (state === "inactive") {
        hint(t(150));
      } else if (state === "connect") {
        if (canConnect && rows[index].reuse) {
          hint(t(151));
        } else if (canConnect && key === "freeu" && !states.some(item =>
          ["hires", "refiner", "detailer", "ultimate"].includes(item.key) && (item.switches.length || item.reuse))) {
          hint(t(152));
        } else {
          hint(canConnect ? t(149) : t(153));
        }
      } else {
        const usage = inUse ? t(154) : t(150);
        if (!editable[index] || !ui.detailPanel) hint(editable[index] ? usage : usage + " · " + t(155));
      }
      const previous = (preferences.previousOverrides ?? preferences.overrides)?.[key];
      const feature = states.find(entry => entry.key === key);
      if (editable[index] && !feature?.multiple && typeof previous === "boolean" && previous !== enabled &&
          (!previous || state === "ready")) {
        const caption = previous ? vl(24) : vl(25);
        row.append(button(caption, () => {
          if (job || generation || workflowKey() !== context?.workflowKey || context?.graph !== renderedGraph ||
              context?.target?.id !== renderedTarget) return;
          const control = graphSwitch(toggle);
          if (control) writeGraphWidgets([{ ...control, value: previous }]);
          renderControls();
        }, { disabled: processingLocked }));
      }
      // Keep the two independent model controls together, even when the
      // post-processing path needs a new connection. Never duplicate a control.
      if (key==="freeu" && rows.findIndex(r=>r.key==="freeu")===index)
        return element("div",{className:"vf-freeu"},ui.baseGeneration,row);
      return row;
    }));
  }
  const configured=ui.detailPanel && detailChain(context?.prompt,context?.target,objectInfo)?.slots;
  const anyDetail=!configured || configured.some(item=>context.prompt[item.gate].inputs.enabled===true);
  const canStart = Boolean(!connecting && displayedFile() && context?.target?.boundary && !restoring && !generation && !choosingFolder);
  const custom = states.some(({ key, enabled, state }) => enabled && state === "ready" &&
    (key !== "detailer" || anyDetail) && !["freeu", "dynamic"].includes(key));
  renderFinishButton(canStart && custom, canStart && Boolean(hiresSwitch(states)));
  ui.restore.disabled = processingLocked;
  ui.capture.disabled = Boolean(restoring || job || generation) || !nativeFiles().length;
  ui.sourceFolder.textContent = folderCaption("source");
  ui.sourceFolder.title = ui.sourceFolder.textContent;
  ui.sourceFolder.disabled = Boolean(job) || restoring || choosingFolder;
  ui.useDefaultSource.disabled = ui.sourceFolder.disabled || (preferences.root === "output" && !preferences.folder);
  ui.configuredSources.disabled = ui.sourceFolder.disabled;
  ui.configuredSources.value = configuredSources.has(preferences.root) ? preferences.root : "";
  ui.target.disabled = processingLocked || !context?.target;
  const offSwitches = outputSnapshot(context?.graph, context?.target?.id)?.offSwitches;
  ui.allOff.disabled = processingLocked || (!offSwitches && !postProcessingSwitches(states).some(({ widget }) => widget.value));
  vfMark(ui.allOff,offSwitches?23:22);
  ui.allOff.textContent = offSwitches ? t(23) :
    t(22);
  ui.panelMessage.textContent = context?.target?.boundary ? "" : t(156);
  const detail = states.find(state => state.key === "detailer");
  detailEnabled = job?.plan.stages.some(stage => stage.group === "detailer") ||
    (detail?.enabled && anyDetail && detail.state === "ready");
  updatePreviewControls();
  renderDetailWindow();
  renderResultStorage();
  renderPreviewSettings(states);
  if (ui.detailPanel) renderSlots(processingLocked);
  if (ui.risk) renderRisk();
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
      const current = job?.progress.stage ?? generation?.active?.progress.stage;
      if (current && !previewEnabled(current)) clearPreview();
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
  const group = generationGroup(run);
  if (!live && !group.pending?.size && !group.submitting) {
    renderProgress({ overall: group.completed / group.count, fraction: 0 }, group.completed === group.count, group);
    return;
  }
  const overall = (group.settled + (stage?.overall ?? 0)) / group.count;
  renderProgress({ overall: Math.min(0.99, overall), fraction: live ? stage?.fraction ?? null : 0,
    stage: stage?.stage, steps: stage?.steps }, !live && group.completed === group.count, group);
}

function renderProgress(progress, complete = false, activity = job) {
  const overall = complete ? 1 : progress?.overall ?? (activity ? null : 0);
  const current = complete ? 1 : progress ? progress.fraction : activity ? null : 0;
  setBar(ui.overall, overall);
  setBar(ui.current, current);
  const settled = activity?.count && !activity.pending?.size && !activity.submitting && activity.settled > 0;
  ui.overallText.textContent = overall === null ? "—" : (complete ? "100%" : activity ?
    `${settled ? "" : "≈"}${Math.min(99, Math.round(overall * 100))}%` : "");
  const percent = current === null ? "—" : `${Math.round(current * 100)}%`;
  ui.currentText.textContent = (activity || complete) ? progress?.steps ? `${progress.steps} · ${percent}` : percent : "";
  ui.vfStage=progress?.stage?.name;
  ui.stageText.textContent = vfStageName(ui.vfStage);
  if (activity) {
    const elapsed = Math.floor((Date.now() - activity.started) / 1000);
    ui.elapsed.textContent = `${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, "0")}`;
  }
}

// Use the selected output only. Never guess between inactive Hires branches.
function hiresSwitch(states) {
  const hires = states.find(item => item.key === "hires");
  if (hires?.state !== "ready") return null;
  const choices = hires.multiple ? hires.switches.filter(item => item.inUse) : hires.switches;
  return choices.length === 1 && choices[0].state === "ready" ? choices[0] : null;
}

// Only the job snapshot changes. The editor, graph widgets and undo stack stay untouched.
function withAutoHires(output, targetId, info) {
  const target = discover(output).find(item => item.id === targetId);
  if (!target?.boundary) throw new Error(target?.reason || t(341));
  const gate = hiresSwitch(featureStates(output, target, info));
  if (!gate) throw new Error(t(471));
  const node = output[gate.id];
  return { ...output, [gate.id]: { ...node, inputs: { ...node.inputs, [gate.field]: true } } };
}

function renderFinishButton(custom = false, auto = false) {
  const busy = Boolean(job);
  ui.finish.hidden = ui.autoHires.hidden = busy;
  ui.finish.disabled = busy || !custom;
  ui.autoHires.disabled = busy || !auto;
  ui.autoHires.title = t(auto || !displayedFile() ? 470 : 471);
  ui.cancelFinish.hidden = !busy;
  ui.cancelFinish.title = t(job?.stopUnavailable ? 158 : 159);
  ui.cancelFinish.disabled = !job?.accepted || Boolean(job.terminal || job.stopPending || job.stopUnavailable);
}

async function stopPostProcessing() {
  const active = job;
  if (!active?.accepted || !active.id || active.terminal || active.stopPending || active.stopUnavailable ||
      active.session !== serverSession) return;
  active.stopPending = true;
  renderFinishButton();
  showStatus(t(161));
  try {
    const response = await api.fetchApi(`/jobs/${encodeURIComponent(active.id)}/cancel`, { method: "POST" });
    const result = response.ok ? await response.json() : null;
    if (job !== active || active.terminal || active.session !== serverSession) return;
    if ([404, 405, 501].includes(response.status)) {
      active.stopUnavailable = true;
      showStatus(t(158), true);
      return;
    }
    if (!response.ok) throw new Error(`ComfyUI job cancellation HTTP ${response.status}`);
    active.stopDispatched = result?.cancelled === true;
    if (!active.stopDispatched) {
      showStatus(t(162));
    }
  } catch {
    if (job === active && !active.terminal && active.session === serverSession) {
      showStatus(t(163), true);
    }
  } finally {
    active.stopPending = Boolean(active.stopDispatched);
    if (job === active && !active.terminal) renderFinishButton();
  }
}

async function nativeJobStopped(active) {
  if (active.session !== serverSession) throw new Error(t(164));
  if (active.interrupted) return true;
  let response;
  try { response = await api.fetchApi(`/jobs/${encodeURIComponent(active.id)}`); }
  catch { return false; }
  if (response.ok) {
    const status = (await response.json().catch(() => null))?.status;
    if (!status) return false;
    active.missingJob = 0;
    active.seenJob = true;
    return status === "cancelled";
  }
  if (response.status !== 404 || (!active.stopDispatched && !active.seenJob) || ++active.missingJob < 2) return false;
  const history = await request("/history/" + encodeURIComponent(active.id));
  return !history?.[active.id];
}

function acceptEvent(active, message) {
  if (job !== active) return;
  const { data, type } = message;
  if (type === "preview") {
    const stage = active.progress.stage;
    if (!active.acceptPreview || !preferences.live || !stage || (!ui.previewSettings.hidden && !previewEnabled(stage)) || !dialog.open) return;
    if (message.metadata?.prompt_id && message.metadata.prompt_id !== active.id) return;
    if (stage.group === "detailer") {
      if (!allowDetailPreview(active.progress, stage, message.metadata, active.id)) return;
    } else if (message.metadata?.node_id != null && String(message.metadata.node_id) !== stage.id) return;
    void decodePreview(data, stage.group === "detailer");
    return;
  }
  if (!data || (active.id && data.prompt_id && data.prompt_id !== active.id)) return;
  if (!active.id && data.prompt_id) active.id = data.prompt_id;
  if(type==="executed") detailResult(data);
  if (type === "executing") {
    active.acceptPreview = data.node != null;
    clearPreview();
  }
  if (type === "execution_error" || type === "execution_interrupted") {
    active.acceptPreview = false;
    clearPreview();
  }
  if (type === "execution_error") vfCanvasNotice(data,true,active.id);
  if (type === "execution_interrupted" && data.prompt_id && data.prompt_id === active.id) {
    active.interrupted = true;
  }
  active.progress.update(message);
  markCurrentSlot(active.progress.stage);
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

function randomSeedValue() {
  const words = crypto.getRandomValues(new Uint32Array(2));
  return (words[0] & 0x1fffff) * 2 ** 32 + words[1];
}

// ComfyUI can advance a random seed only after queueing. Replace the bundled
// examples' zero placeholders before the first panel or canvas submission.
// Use the installed node definitions once on fresh examples. The serialized
// values also work in readers without this hook. Saved graphs keep user edits.
const detailDefinitions=new Map();
const faceWidgetNames=("guide_size guide_size_for max_size seed control_after_generate steps cfg sampler_name scheduler denoise "+
  "feather noise_mask force_inpaint bbox_threshold bbox_dilation bbox_crop_factor sam_detection_hint sam_dilation "+
  "sam_threshold sam_bbox_expansion sam_mask_hint_threshold sam_mask_hint_use_negative drop_size wildcard cycle "+
  "inpaint_model noise_mask_feather tiled_encode tiled_decode").split(" ");
function initializeNewDetailers(data){
  const fresh=data.extra.vf_fresh_detailers;
  if(!Array.isArray(fresh)) return;
  delete data.extra.vf_fresh_detailers;
  for(const id of fresh){
    if(!Number.isSafeInteger(id)) continue;
    for(const [offset,type,fields] of [[0,"UltralyticsDetectorProvider",["model_name"]],[1,"FaceDetailer",faceWidgetNames]]){
      const n=data.nodes.find(item=>item.id===id+offset && item.type===type);
      const input=detailDefinitions.get(type)??objectInfo?.[type]?.input;
      if(!input || !Array.isArray(n?.widgets_values)) continue;
      fields.forEach((key,index)=>{
        const def=input.required?.[key]??input.optional?.[key];
        const options=Array.isArray(def?.[0])?def[0]:def?.[1]?.options;
        // A native 512 default must not replace the saved eight-slot guide.
        // Preserve any other explicit value in a customized template.
        if(key==="guide_size" && ![512,DETAIL_GUIDE_SIZE].includes(n.widgets_values[index])) return;
        const value=key==="guide_size"?detailGuideDefault(def?.[1]):
          isSamplingField(key) && options?.includes(FACE_BASE[key])?FACE_BASE[key]:def?.[1]?.default??options?.[0];
        if(isSamplingField(key) && typeof value==="string" && n.widgets_values_named) n.widgets_values_named[key]=value;
        if(["number","boolean","string"].includes(typeof value) && index<n.widgets_values.length)
          n.widgets_values[index]=value;
      });
    }
  }
}
// Operate on Comfy's in-memory workflow load copy, never the source file.
// The registry is populated before beforeConfigureGraph. A partial or absent
// registry is not evidence that packages are uninstalled.
const VF_GUARD = "vf_optional_v1";
function configureOptional(data, registry, modelList) {
  if (!Array.isArray(data?.nodes) || !Array.isArray(data.links) ||
      !registry?.RestoreStudioAnchor || !data.nodes.some(n => n?.type === "RestoreStudioAnchor")) return;
  const nodes = new Map(data.nodes.map(n=>[String(n.id),n]));
  const links = new Map(), destinations = new Map();
  for (const link of data.links) {
    if (!link) continue;
    const [id,src,,dst] = Array.isArray(link) ? link : [link.id,link.origin_id,0,link.target_id];
    links.set(id,nodes.get(String(src)));
    const users=destinations.get(String(src))??new Set();
    users.add(nodes.get(String(dst)));
    destinations.set(String(src),users);
  }
  const port = (node,name) => node?.inputs?.find(i=>i.name===name);
  const input = (node,name) => links.get(port(node,name)?.link);
  const own = (node,consumer) => {
    const users=destinations.get(String(node.id));
    return users?.size===1 && users.has(consumer);
  };
  const value = (n,k,i) => n?.widgets_values_named?.[k] ?? n?.widgets_values?.[i];
  function write(n,i,v) {
    n.widgets_values[i]=v;
    if(n.widgets_values_named) n.widgets_values_named.enabled=v;
  }
  // Restore only changes we own. Never turn a manually muted/bypassed node on.
  function guard(n,missing,model=null) {
    if(!n) return;
    const index=n.type==="RestoreStudioDetailSwitch"?0:1;
    const toggle=["RestoreStudioImageStage","RestoreStudioTextStage","RestoreStudioDetailSwitch"].includes(n.type);
    const prior=n.properties?.[VF_GUARD];
    const marked=prior?.type===n.type && prior.id===n.id;
    if(!missing.length && !model) {
      if(!marked) return;
      if(toggle && prior.off && value(n,"enabled",index)===false && Array.isArray(n.widgets_values) &&
          port(n,"enabled")?.link==null && !(n.mode??0)) write(n,index,true);
      if(!toggle && prior.bypass && n.mode===4) n.mode=0;
      delete n.properties[VF_GUARD];
      return;
    }
    if(!toggle && n.mode!==0 && n.mode!=null && !marked) return;
    if(toggle && ((n.mode??0)!==0 || !Array.isArray(n.widgets_values) ||
       port(n,"enabled")?.link!=null || typeof value(n,"enabled",index)!=="boolean")) return;
    const mark=marked?prior:{id:n.id,type:n.type};
    mark.missing=missing;
    mark.model=model;
    if(toggle) {
      if(value(n,"enabled",index)) { mark.off=true; write(n,index,false); }
    } else if((n.mode??0)===0) {
      mark.bypass=true;
      n.mode=4;
    }
    (n.properties??={})[VF_GUARD]=mark;
  }
  const absent=types=>types.filter(t=>!registry[t]);
  for(const root of nodes.values()) {
    if(!input(root,"on_false") || (root.mode??0)!==0 || port(root,"enabled")?.link!=null) continue;
    const stage=value(root,"stage",0);
    let top=input(root,"on_true");
    if(root.type==="RestoreStudioTextStage" && stage==="dynamic" && top?.type==="DPRandomGenerator") {
      const missing=absent(["DPRandomGenerator"]);
      guard(root,missing);
      if(own(top,root)) guard(top,missing);
      continue;
    }
    if(root.type!=="RestoreStudioImageStage" || stage!=="detailer") continue;
    const slots=[],seen=new Set();
    let consumer=root, nextFace=null;
    while(top?.type==="RestoreStudioDetailSwitch" && !seen.has(top)) {
      // The lower switch normally feeds both the next face and its switch.
      const users=destinations.get(String(top.id));
      if(!users?.has(consumer) || [...users].some(n=>n!==consumer&&n!==nextFace)) break;
      seen.add(top);
      const face=input(top,"on_true"),detector=input(face,"bbox_detector");
      if(face?.type!=="FaceDetailer" || detector?.type!=="UltralyticsDetectorProvider" ||
         input(face,"image")!==input(top,"on_false")) break;
      slots.push({gate:top,face,detector});
      consumer=top;
      top=input(top,"on_false");
      nextFace=face;
    }
    if(!slots.length && top?.type==="FaceDetailer" && input(top,"bbox_detector")?.type==="UltralyticsDetectorProvider"){
      slots.push({gate:root,face:top,detector:input(top,"bbox_detector")});
      top=input(top,"image");
    }
    if(!slots.length || top!==input(root,"on_false")) continue;
    const missing=absent(["FaceDetailer","UltralyticsDetectorProvider"]);
    const missingModels=[];
    for(const {gate,face,detector} of slots) {
      const selected=value(detector,"model_name",0);
      const unavailable=!missing.length && Array.isArray(modelList) && port(detector,"model_name")?.link==null &&
        typeof selected==="string" && !modelList.includes(selected);
      if(unavailable) missingModels.push(selected||"face_yolov8m.pt");
      if(gate!==root) guard(gate,missing,unavailable?(selected||"face_yolov8m.pt"):null);
      if(own(face,gate)) {
        guard(face,missing);
        if(own(detector,face)) guard(detector,missing);
      }
    }
    guard(root,missing,missingModels.length===slots.length?missingModels[0]:null);
  }
}

function loadOptional(data) {
  const spec=detailDefinitions.get("UltralyticsDetectorProvider")?.required?.model_name;
  configureOptional(data,typeof LiteGraph==="undefined"?null:LiteGraph.registered_node_types,
      Array.isArray(spec?.[0])?spec[0]:spec?.[1]?.options);
}

// A bypassed branch may have disappeared from the serialized prompt. Keep its
// panel row locked instead of offering to create a second connection.
function lockedFeatures(rows,ctx) {
  if(!ctx?.prompt || !ctx.target?.id || !ctx.graph?.getNodeById) return rows;
  let reachable;
  try { reachable=ancestors(ctx.prompt,ctx.target.id); } catch { return rows; }
  const locked=[];
  for(const id of reachable){
    const rec=ctx.prompt[id], key=rec.inputs?.stage;
    if(!["dynamic","detailer"].includes(key)) continue;
    const n=outputNode(ctx.graph,id),mark=n?.properties?.[VF_GUARD];
    if(!mark || mark.id!==n.id || mark.type!==n.type || !Array.isArray(mark.missing)) continue;
    locked.push({key,name:key==="dynamic"?n.title:"ADetailer",enabled:false,state:"locked",
      missingNodes:mark.missing,missingFile:mark.model,lockId:id});
  }
  if(!locked.length) return rows;
  return rows.flatMap(row=>{
    const matches=locked.filter(l=>l.key===row.key);
    if(!matches.length) return [row];
    if(!row.toggle) return matches;
    return [matches.find(l=>l.lockId===row.toggle.id)??row];
  }).concat(locked.filter(l=>rows.some(r=>r.key===l.key&&r.toggle) &&
    !rows.some(r=>r.key===l.key&&(!r.toggle||r.toggle.id===l.lockId))));
}

function initializeExampleSeeds(data) {
  if (!SUPPORTED_WORKFLOW_VERSIONS.includes(data?.extra?.visual_finisher_version) || !Array.isArray(data.nodes) ||
      !data.nodes.some(node => node?.type === "RestoreStudioAnchor")) return;
  initializeNewDetailers(data);
  const indices = { KSampler: 0, DPRandomGenerator: 1, FaceDetailer: 3 };
  for (const node of data.nodes) {
    if (!Object.hasOwn(indices, node?.type)) continue;
    const index = indices[node.type];
    const values = node.widgets_values;
    const named = node.widgets_values_named;
    if (!Array.isArray(values) || values[index] !== 0 || values[index + 1] !== "randomize") continue;
    if (node.inputs?.some(input => input.name === "seed" && input.link != null)) continue;
    if (named && ((named.seed != null && named.seed !== 0) ||
        (named.control_after_generate != null && named.control_after_generate !== "randomize"))) continue;
    const seed = randomSeedValue() || 1;
    values[index] = seed;
    if (named?.seed === 0) named.seed = seed;
  }
}

function applyPostProcessingSeeds(prompt, workflow) {
  // Direct requests skip the native queue's after-generation widget callbacks.
  // Change only this request, never the live graph or a manually fixed seed.
  const supported = new Set(["KSampler", "KSamplerAdvanced", "FaceDetailer", "DPRandomGenerator",
    "UltimateSDUpscale", "UltimateSDUpscaleNoUpscale"]);
  for (const saved of workflow?.nodes ?? []) {
    const node = prompt[String(saved.id)];
    if (!node || !supported.has(node.class_type)) continue;
    const field = node.class_type === "KSamplerAdvanced" ? "noise_seed" : "seed";
    if (!Number.isSafeInteger(node.inputs[field])) continue;
    const values = saved.widgets_values;
    const mode = Array.isArray(values)
      ? values.find((value, i) => i > 0 && Number.isFinite(values[i - 1]) &&
        ["randomize", "fixed", "increment", "decrement"].includes(value))
      : values?.control_after_generate;
    if (mode === "randomize") node.inputs[field] = randomSeedValue();
  }
}

async function finish(canvasSelection, autoHires = false) {
  if (!canvasSelection && pendingMainPrompts()) return;
  if (preflighting || connecting || job || generation || restoring || choosingFolder || (!canvasSelection && toolbarBusy)) return;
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
  resetSlotReport();
  ui.elapsed.textContent = "0:00";
  renderGallery();
  renderProgress(active.progress);
  showStatus(t(165));
  let monitor;
  let timer;
  let completed = false;
  let stopped = false;
  let previewError;
  let historyStored = true;
  try {
    await refreshServerSession();
    const session = active.session = serverSession;
    const { output: snapshot, workflow } = canvasSelection?.snapshot ?? await app.graphToPrompt(selectedGraph);
    if (selectedGraph !== graph() || selectedWorkflow !== workflowKey() ||
        (!canvasSelection && fileKey(source) !== fileKey(displayedFile()))) {
      throw new Error(t(166));
    }
    objectInfo = await request("/object_info");
    const output = autoHires ? withAutoHires(snapshot, selectedId, objectInfo) : snapshot;
    active.plan = makePlan(output, selectedId, source, jobToken, objectInfo);
    if (autoHires && !active.plan.stages.some(stage => stage.group === "hires")) throw new Error(t(471));
    if (active.resultsFolder) active.plan.prompt[active.plan.result].inputs.results_folder = active.resultsFolder;
    const hasDynamic=Object.values(active.plan.prompt).some(node=>node.class_type==="DPRandomGenerator");
    const info=(hasDynamic || ui.risk) ? await request(ROUTE+"/metadata?"+new URLSearchParams(source)) : null;
    if(ui.risk){
      ui.riskMode="post";
      memorySample=await queryMemory();
      const target=discover(output).find(item=>item.id===selectedId);
      const estimate=estimateResolution(output,target,info,memorySample);
      active.estimate=estimate;
      renderRisk();
      if((!canvasSelection&&!dialog.open) || !(await confirmResolution(estimate))) {
        showStatus(t(167));return;
      }
      if(!canvasSelection && (!dialog.open || context?.target?.id!==selectedId || !displayedFile() || fileKey(source)!==fileKey(displayedFile()))) return;
    }
    if (hasDynamic) {
      // Compare the original template and seed before a fresh draw makes a
      // match impossible. Unmatched generators still run in their normal mode.
      reuseDynamicMetadata(active.plan, info.metadata);
    }
    applyPostProcessingSeeds(active.plan.prompt, workflow);
    active.progress = new JobProgress(active.plan.stages);
    const socketUrl = new URL(api.apiURL("/ws?" + new URLSearchParams({ clientId: jobToken })), location.href);
    socketUrl.protocol = socketUrl.protocol === "https:" ? "wss:" : "ws:";
    monitor = openMonitor(socketUrl, message => acceptEvent(active, message));
    const monitoring = await monitor.ready;
    if (!monitoring) monitor.close();
    if (selectedGraph !== graph() || selectedWorkflow !== workflowKey() || outputNode(selectedGraph, selectedId) !== selectedNode) {
      throw new Error(t(84));
    }
    // The gallery may have closed or changed during metadata and memory checks.
    if (canvasSelection && fileKey(canvasImage(canvasSelection, true)?.source) !== fileKey(source)) {
      throw new Error(t(100));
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
    if (!submitted.prompt_id) throw new Error(t(168));
    active.id = submitted.prompt_id;
    active.accepted = true;
    renderControls();
    renderProgress(active.progress);
    showStatus(monitoring ? t(169) :
      t(170));
    timer = setInterval(() => renderProgress(active.progress), 1000);
    const history = await trackHistory(request, active.id, undefined, () => nativeJobStopped(active));
    active.terminal = true;
    renderFinishButton();
    const failure = (history?.status?.messages || []).find(([kind]) => ["execution_error", "execution_interrupted"].includes(kind));
    if (!history || failure?.[0] === "execution_interrupted") {
      stopped = true;
      return;
    }
    const files = history.outputs?.[active.plan.result]?.images;
    if (history.status?.status_str === "error" || !files?.length) {
      if (failure) throw Object.assign(new Error(vfErrorText(failure[1])),{canvas:true,prompt_id:active.id});
      throw new Error(t(171));
    }
    if (session !== serverSession) throw new Error(t(164));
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
    if (stopped) showStatus(t(172),false,false);
    else if (previewError) showStatus(t(173, previewError.message), true);
    else if (completed && !historyStored) showStatus(t(174), true);
    else if (completed) showStatus(active.resultsFolder ?
      t(175, active.resultsPath) :
      t(176));
  }
}

function toggleInspect(next = !inspect) {
  const file = displayedFile();
  if (inspect === next || (next && (!file || job))) return;
  clearTimeout(inspectClickTimer);
  hideImageHint();
  drag = null;
  const key = fileKey(file);
  if (next) panelViewport = { key, zoom, pan, pixelView };
  inspect = next;
  ui.workspace.classList.toggle("rs-inspect", inspect);
  vfMark(ui.inspect,inspect?33:32);
  vfMark(ui.close,inspect?44:43);
  ui.inspect.textContent = inspect ? t(33) : `⛶ ${expandLabel}`;
  ui.inspect.setAttribute("aria-label", inspect ? ui.inspect.textContent : expandLabel);
  ui.inspect.title = inspect ? ui.inspect.textContent : expandHint;
  ui.inspect.classList.toggle("rs-accent", !inspect);
  ui.zoomHint.hidden = !inspect;
  (inspect ? ui.imageTools : ui.galleryNavigation).prepend(ui.navigation);
  ui.close.title = inspect ? t(44) : t(43);
  ui.close.setAttribute("aria-label", ui.close.title);
  if (!inspect && panelViewport?.key === key) {
    ({ zoom, pan, pixelView } = panelViewport);
    applyZoom();
  } else resetZoom();
  if (!inspect) panelViewport = undefined;
  layoutStageImage();
  renderDetailWindow();
}

function nativeZoom() {
  const fitted = fitBounds(ui.stageFrame.getBoundingClientRect(), ui.image.naturalWidth, ui.image.naturalHeight);
  const width = fitted?.width ?? ui.image.clientWidth;
  return width && ui.image.naturalWidth ? ui.image.naturalWidth / width : 1;
}

function fitToPixels() {
  clearTimeout(inspectClickTimer);
  if (job || !ui.image.naturalWidth) return;
  pixelView = true;
  zoom = nativeZoom();
  pan = [0, 0];
  applyZoom();
}

function togglePixelFit() {
  if (pixelView || Math.abs(zoom - 1) > 0.000001 || pan.some(Boolean)) resetZoom();
  else fitToPixels();
}

function wheelImage(event) {
  if (job) return;
  event.preventDefault();
  clearTimeout(inspectClickTimer);
  // In a large panel 1:1 may be smaller than Fit. Approach Fit smoothly from below.
  const requested = zoom * Math.exp(-event.deltaY / 540);
  const floor = inspect ? 0.15 : 1;
  const lower = zoom < floor ? Math.min(zoom, nativeZoom()) : floor;
  const next = clamp(requested, lower, Math.max(30, zoom));
  if (!inspect && (next === 1 || (zoom < 1 && next >= 1))) return resetZoom();
  if (next === zoom) return;
  pixelView = false;
  const image = ui.image.getBoundingClientRect();
  const ratio = 1 - next / zoom;
  pan = !inspect && next < 1 ? [0, 0] :
    [pan[0] + (event.clientX - image.left - image.width / 2) * ratio,
      pan[1] + (event.clientY - image.top - image.height / 2) * ratio];
  zoom = next;
  applyZoom();
}

function stepInspectionZoom(direction) {
  if (!inspect || !displayedFile() || !ui.image.naturalWidth) return;
  clearTimeout(inspectClickTimer);
  pixelView = false;
  const native = nativeZoom();
  const next = clamp(zoom * Math.pow(1.2, direction), Math.min(0.15, native, zoom), Math.max(30, native, zoom));
  pan = pan.map(offset => offset * next / zoom);
  zoom = next;
  applyZoom();
}

async function imageResponse(file) {
  const response = await fetch(imageUrl(file), { credentials: "same-origin" });
  if (!response.ok) throw new Error(t(177));
  return response;
}

// Save the original bytes. Restrict the native picker and independently check
// its result: a typed filename can override the filter on some platforms.
const imageSaveTypes = Object.freeze({
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp",
});
function imageSaveOptions(filename) {
  const ext = /\.(?:png|jpe?g|webp)$/i.exec(filename)?.[0].toLowerCase();
  if (!ext) throw new Error(t(177));
  return {
    id: "restore-studio", suggestedName: filename, excludeAcceptAllOption: true,
    types: [{ description: ext.slice(1).toUpperCase(), accept: { [imageSaveTypes[ext]]: [ext] } }],
  };
}

async function saveImage() {
  const file = displayedFile();
  if (!file || job) return;
  const options = imageSaveOptions(file.filename);
  if (typeof window.showSaveFilePicker === "function") {
    let handle;
    try {
      handle = await window.showSaveFilePicker(options);
    } catch (error) {
      if (error.name === "AbortError") return;
      if (error.name !== "SecurityError") throw error;
    }
    if (handle) {
      const ext = file.filename.slice(file.filename.lastIndexOf(".")).toLowerCase();
      const name = handle.name || "";
      const stem = name.slice(0, -ext.length);
      if (!stem.trim() || !name.toLowerCase().endsWith(ext) ||
          (/\.(?:png|jpe?g|webp)$/i.test(stem) && name !== file.filename)) {
        const base = name.replace(/(?:\.(?:png|jpe?g|webp))+$/i, "").replace(/[. ]+$/, "");
        showStatus(t(3) + " · " + (name || "…") + " → " + (base ? base + ext : file.filename), true);
        return;
      }
      const response = await imageResponse(file);
      const target = await handle.createWritable();
      await response.body.pipeTo(target);
      showStatus(t(178));
      return;
    }
  }
  const url = URL.createObjectURL(await (await imageResponse(file)).blob());
  const link = element("a", { href: url, download: file.filename });
  dialog.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  showStatus(t(179));
}

async function copyImage() {
  const file = displayedFile();
  if (!file || job) return;
  if (!navigator.clipboard?.write || !window.ClipboardItem) throw new Error(t(180));
  const png = imageResponse(file).then(async response => {
    const blob = await response.blob();
    if (blob.type === "image/png") return blob;
    const bitmap = await createImageBitmap(blob);
    try {
      const canvas = element("canvas", { width: bitmap.width, height: bitmap.height });
      canvas.getContext("2d").drawImage(bitmap, 0, 0);
      return await new Promise((resolve, reject) => canvas.toBlob(result => result ? resolve(result) : reject(new Error(t(357)))));
    } finally { bitmap.close(); }
  });
  await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]);
  showStatus(t(181));
}

async function showMetadata() {
  const file = displayedFile();
  if (!file) return;
  const info = await request(ROUTE + "/metadata?" + new URLSearchParams(file));
  const summary = `${file.filename}\n${info.width} × ${info.height} · ${info.format}\n\n`;
  ui.infoText.textContent = summary + Object.entries(info.metadata).map(([key, value]) => `${key}\n${metadataText(key, value)}`).join("\n\n");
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
  if (pendingMainPrompts()) return;
  if (ui.mainEditor && !ui.mainEditor.panel.hidden) showMainEditor(false, true);
  canvasLookup = null;
  hideImageHint();
  if (inspect) toggleInspect(false);
  if (ui.info.open) ui.info.close();
  for(const box of [ui.shelfUI?.entry,ui.shelfUI?.manager,ui.shelfUI?.fixed])if(box?.open)box.close();
  if (ui.historyConfirm?.open) ui.historyConfirm.close();
  clearInterval(workflowTimer);
  closeContextMenu();
  clearPreview();
  if (dialog.open) dialog.close();
}

function makeParameterControls() {
  const sizeMissing = vl(182);
  const samplerMissing = vl(183);
  const hiresMissing = vl(184);
  ui.parameters = {};
  function parameter(key, name, missing, { integer = false, withHint = true } = {}) {
    const dropdown = key === "checkpoint" || isSamplingField(key);
    const input = element(dropdown ? "select" : "input",
      { ...(dropdown ? {} : { type: "number" }), disabled: true, "aria-label": name });
    const hint = withHint ? element("p", { className: "rs-panel-message" }) : null;
    if (hint) {
      hint.id = `vf-parameter-${key}-hint`;
      input.setAttribute("aria-describedby", hint.id);
    }
    on(input, "change", watch(() => setParameter(key)));
    ui.parameters[key] = { input, hint, missing, integer };
    return element("div", { className: "rs-feature" }, label(name, input), ...(hint ? [hint] : []));
  }

  const checkpoint = parameter("checkpoint", vl(185),
    vl(186));
  checkpoint.className = "rs-parameter-checkpoint";
  const width = parameter("width", vl(187), sizeMissing, { integer: true });
  const height = parameter("height", vl(188), sizeMissing, { integer: true, withHint: false });
  const sizeHint = ui.parameters.width.hint;
  ui.parameters.height.input.setAttribute("aria-describedby", sizeHint.id);
  ui.currentRatio = element("option", { value: "", text: "—", hidden: true, disabled: true });
  ui.ratioOptions = RESOLUTION_PRESETS.map(preset => ({
    preset, option: element("option", { value: preset.ratio, text: preset.ratio }),
  }));
  ui.aspectRatio = element("select", {
    disabled: true, "aria-label": vl(189), "aria-describedby": sizeHint.id,
    onchange: watch(selectAspectRatio),
  }, ui.currentRatio, ...ui.ratioOptions.map(item => item.option),
    element("option", { value: "custom", text: vl(190) }));
  const resolutionHeading = label(vl(191), ui.aspectRatio);
  resolutionHeading.className = "rs-resolution-heading";
  const swapLabel = vl(21);
  ui.swapResolution = button("↻", watch(swapResolution), {
    className: "rs-primary rs-swap-resolution", title: swapLabel, "aria-label": swapLabel, disabled: true,
  });
  const resolution = element("div", { className: "rs-resolution", role: "group",
    "aria-label": vl(191) }, width, ui.swapResolution, height);
  const steps = parameter("steps", vl(192),
    vl(193),
    { integer: true });
  const cfg = parameter("cfg", "CFG", samplerMissing);
  const seed = parameter("seed", vl(194),
    vl(195),
    { integer: true });
  seed.classList.add("rs-parameter-seed");
  ui.randomSeed = element("input", { type: "checkbox", checked: true, disabled: true, onchange: watch(setRandomSeed) });
  seed.append(label(vl(196), ui.randomSeed));
  const scale = parameter("scale", vl(197),
    vl(198));
  const hiresSteps = parameter("hiresSteps", vl(199), hiresMissing, { integer: true });
  const denoise = parameter("denoise", vl(200), hiresMissing);

  const panel = element("aside", { className: "rs-panel rs-parameter-panel" },
    element("details", { open: true }, element("summary", { text: vl(201) }),
      element("section", {}, element("h2", { text: vl(202) }),
        resolutionHeading, resolution, sizeHint, steps, cfg, seed),
      element("section", {}, element("h2", { text: "Hires fix" }), scale, hiresSteps, denoise),
      element("section", { className: "vf-sampling" },
        parameter("sampler_name", vl(295), vl(59), { withHint: false }),
        parameter("scheduler", vl(296), vl(59), { withHint: false }))));
  return { checkpoint, panel };
}

function makeInterface() {
  dialog = element("dialog", { className: "restore-studio", "aria-labelledby": "rs-title" });
  document.body.append(dialog);
  ui = {};

  ui.target = element("select", { hidden: true, "aria-label": vl(203) });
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
  ui.restoreTab = button(vl(11), () => {
    if (gallery !== "restored") changeGallery("restored");
  });
  ui.generatedTab = button(vl(12), () => {
    if (gallery !== "generated") changeGallery("generated");
  });
  ui.resultTab = button(vl(13), () => {
    if (gallery === "results" || job) return;
    const chain = historyFor(displayedFile() ?? resultSource);
    if (!chain) return;
    if (chain.results !== results) useHistory(chain);
    changeGallery("results");
  });
  ui.capture = button(vl(14), captureGenerated, {
    title: vl(204),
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
  ui.generate = button(generateLabel, watch(() => generation ? stopGeneration(false) : startGeneration()),
    { className: "rs-primary rs-accent", disabled: true });
  ui.stopBatch = button(stopBatchLabel, watch(() => stopGeneration(true)),
    { className: "rs-primary rs-accent rs-batch-stop", hidden: true, disabled: true, "data-stopping": "true",
      title: stopBatchHint });
  ui.generationHint = element("p", { className: "rs-panel-message" });
  const generationPanel = element("section", { className: "rs-generation rs-run-actions" },
    element("div", { className: "rs-batch-fields" },
      label(vl(205), ui.batchCount), label(vl(206), ui.batchSize)),
    ui.generate, ui.stopBatch, ui.generationHint);
  ui.status = element("output", { className: "rs-status", role: "status", "aria-live": "polite" });
  ui.close = button("×", () => inspect ? toggleInspect(false) : closeStudio(), {
    className: "rs-primary rs-close", title: vl(43),
    "aria-label": vl(43),
  });
  ui.zoomHint = element("span", { className: "rs-zoom-hint", hidden: true,
    text: vl(207) });
  const credits = element("div", { className: "rs-credits" },
    element("span", { "aria-hidden": "true", text: "·" }),
    element("span", {}, "by ", element("a", {
      href: "https://www.reddit.com/user/FOR_000/", target: "_blank", rel: "noopener noreferrer", text: "FOR_000",
    })),
    element("span", { "aria-hidden": "true", text: "·" }),
    element("a", {
      href: "https://github.com/flynbird-cyber", target: "_blank", rel: "noopener noreferrer", text: "GitHub flynbird-cyber ↗",
    }));
  ui.vfSelectors={basic:vfPicker('basic',330),extra:vfPicker('extra',331)};
  ui.vfRawNotice=element('span');
  ui.vfNoticeFallback=element('span',{text:vl(333)});
  ui.vfCanvas=element('div',{className:'vf-canvas-notice',role:'status',hidden:true},
    element('strong',{text:vl(332)}),' – ',ui.vfNoticeFallback,ui.vfRawNotice);
  ui.vfThanks=element('div',{className:'vf-thanks',hidden:vfLocale!=='uk'},
    element('span',{lang:'uk',text:'З особистою вдячністю Maxim Boldson, GameGPU'}),
    element('small',{lang:'en',text:'With personal gratitude to Maxim Boldson of GameGPU'}));
  vfSelection(vfController?.selected || vfLocale);
  dialog.lang=vfLocale;
  const brand = element("div", { className: "rs-brand" },
    element("div", { className: "rs-brand-line" },
      element("h1", { id: "rs-title" }, "Visual Finisher",
        element("span", { className: "rs-version", title: `Visual Finisher v${VERSION} · Patch 1`, text: `v${VERSION}` })), credits),
    element("div", { className: "vf-languages" }, vfLanguageLabel(), ui.vfSelectors.basic, ui.vfSelectors.extra, ui.vfThanks),
    ui.zoomHint);
  ui.header = element("header", { className: "rs-header" }, element("div",{className:"vf-status-area"},ui.status,ui.vfCanvas), brand, ui.close);

  ui.image = element("img", { alt: vl(208), draggable: false, hidden: true, decoding: "async" });
  ui.empty = element("p", { className: "rs-empty", text: t(76) });
  ui.previewCanvas = element("canvas", { width: 1, height: 1, role: "img",
    "aria-label": vl(209) });
  ui.previewPixels = element("output", { className: "rs-preview-pixels" });
  ui.detailPixels = element("output", { className: "rs-preview-pixels" });
  ui.preview = element("figure", { className: "rs-live-preview", hidden: true }, ui.previewCanvas,
    element("figcaption", { className: "rs-preview-tag" }, element("span",{text:vl(210)}), ui.previewPixels));
  ui.detailCanvas = element("canvas", { width: 1, height: 1, hidden: true, role: "img",
    "aria-label": vl(211) });
  const detailTag = element("figcaption", { className: "rs-preview-tag",
    title: vl(212) },
    ui.detailName = element("span",{text:"ADetailer"}), ui.detailPixels);
  const detailResize = element("span", { className: "rs-preview-resize", "aria-hidden": "true",
    title: vl(213) });
  ui.detailPreview = element("figure", { className: "rs-live-preview rs-detail-preview rs-preview-waiting", hidden: true },
    ui.detailCanvas, detailTag, detailResize);
  bindDetailGesture(detailTag, false);
  bindDetailGesture(detailResize, true);
  ui.pointerHint = element("span", { className: "rs-pointer-hint", "aria-hidden": "true" },
    element("span", { text: vl(214) }),
    element("span", { text: vl(215) }));
  ui.stageFrame = element("div", { className: "rs-image-frame" }, ui.image, ui.empty, ui.preview, ui.detailPreview,
    ui.pointerHint);
  // Observe the frame only. Updating the image must not trigger another resize pass.
  const previewLayout = new ResizeObserver(layoutStageImage);
  previewLayout.observe(ui.stageFrame);
  on(ui.image, "load", layoutStageImage);
  on(ui.image, "pointerenter", showImageHint);
  on(ui.image, "pointerleave", hideImageHint);
  on(ui.stageFrame, "contextmenu", showContextMenu);
  on(ui.image, "wheel", wheelImage);
  on(ui.image, "pointerdown", event => {
    hideImageHint();
    if (job || event.button !== 0 || (!inspect && zoom <= 1)) return;
    event.preventDefault();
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
  on(ui.image, "pointercancel", event => {
    if (drag?.pointerId === event.pointerId) drag = null;
  });
  on(ui.image, "dragstart", event => event.preventDefault());
  on(ui.image, "dblclick", () => toggleInspect());
  on(ui.image, "error", () => {
    hideImageHint();
    if (displayedFile()) showStatus(t(216), true);
  });

  ui.stageText = element("span", { text: t(157) });
  ui.restoreBar = element("progress", { max: 1, value: 0, "aria-label": vl(217) });
  ui.restoreText = element("span", { className: "rs-restore-progress-text" });
  ui.restoreProgress = element("div", { className: "rs-restore-progress rs-progress-idle" },
    element("span", { text: vl(218) }), ui.restoreBar, ui.restoreText);
  ui.overall = element("progress", { max: 1, value: 0, "aria-label": vl(219) });
  ui.current = element("progress", { max: 1, value: 0, "aria-label": vl(220) });
  ui.overallText = element("span", { className: "rs-percentage" });
  ui.currentText = element("span", { className: "rs-percentage" });
  ui.elapsed = element("time");
  const progress = element("div", { className: "rs-progress" },
    ui.restoreProgress,
    element("div", { className: "rs-overall-progress" },
      element("span", { text: vl(221) }), ui.overall, ui.overallText, ui.elapsed),
    element("div", { className: "rs-stage-progress" }, ui.stageText, ui.current, ui.currentText));

  ui.before = icon("‹", vl(37), () => stepGallery(-1));
  ui.after = icon("›", vl(38), () => stepGallery(1));
  ui.prevPage = button(vl(39), () => goToPage(page - 1), { title: vl(222) });
  ui.nextPage = button(vl(40), () => goToPage(page + 1), { title: vl(223) });
  ui.firstPage = button(vl(41), () => goToPage(0), { title: vl(224) });
  ui.lastPage = button(vl(42), () => goToPage(Math.ceil(outputList().length / PAGE) - 1),
    { title: vl(225) });
  ui.thumbnails = element("div", { className: "rs-thumbnails" });
  ui.countText = element("span", { className: "rs-count" });
  ui.pageText = element("span", { className: "rs-page" });
  ui.pageInput = element("input", { type: "number", min: 1, step: 1, className: "rs-page-input",
    "aria-label": vl(226) });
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
  vfMark(ui.inspect,32);
  ui.inspect.title = expandHint;
  ui.zoom = button("1:1", fitToPixels, { className: "rs-zoom" });
  ui.zoomFit = button(vl(34), resetZoom, { className: "rs-zoom" });
  ui.save = button(vl(3), watch(saveImage));
  ui.compareBefore = button("", () => showComparison(true), {
    title: vl(227),
  });
  ui.compareBefore.append(curvedArrow(false), element("span", { text: vl(35) }));
  ui.compareAfter = button("", () => showComparison(false), {
    title: vl(228),
  });
  vfMark(ui.compareBefore,35);vfMark(ui.compareAfter,36);
  ui.compareAfter.append(element("span", { text: vl(36) }), curvedArrow(true));
  const comparison = element("div", { className: "rs-comparison", role: "group",
    "aria-label": vl(229) }, ui.compareBefore, ui.compareAfter);
  for (const control of [ui.before, ui.after, ui.inspect, ui.zoom, ui.zoomFit, ui.save]) {
    control.classList.add("rs-primary");
  }
  ui.imageTools = element("div", { className: "rs-image-tools" },
    element("div", { className: "rs-image-actions" }, ui.inspect, ui.zoom, ui.zoomFit, ui.save));
  ui.navigation = element("div", { className: "rs-navigation" }, ui.before, ui.countText, ui.after);
  ui.galleryNavigation = element("div", { className: "rs-gallery-navigation" }, ui.navigation,
    element("div", { className: "rs-page-number" }, ui.pageInput, ui.pageText),
    element("div", { className: "rs-page-buttons" }, ui.prevPage, ui.nextPage, ui.firstPage, ui.lastPage));
  const galleryControls = element("div", { className: "rs-gallery", tabIndex: 0,
    "aria-label": vl(230) }, ui.thumbnails, ui.galleryNavigation);
  const stage = element("main", { className: "rs-stage" }, ui.stageFrame, progress);

  ui.sourceFolder = button("", watch(() => selectFolder("source")), { className: "rs-source-folder",
    "aria-label": vl(19) });
  ui.useDefaultSource = button(vl(16), useDefaultSource);
  ui.configuredSources = element("select", { hidden: true, "aria-label": vl(124) });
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
  ui.restore = button(vl(15), watch(() => runRestore(false, ui.count)),
    { className: "rs-primary rs-accent" });
  requireMouseClick(ui.restore);
  ui.capture.classList.add("rs-primary");
  const restoreSettings = element("details", { className: "rs-settings" },
    element("summary", { text: vl(231) }),
    ui.sourceFolder, ui.useDefaultSource, ui.configuredSources, label(vl(232), ui.recursive));
  const restorePanel = element("section", { className: "rs-restore rs-run-actions" },
    element("div", { className: "rs-restore-line" }, label(vl(65), ui.count)),
    restoreSettings, ui.restore);

  ui.baseFreeU = element("input", { type: "checkbox", onchange: watch(updateBaseFreeU) });
  ui.baseGeneration = element("div", { className: "rs-feature", hidden: true },
    label(vl(233), ui.baseFreeU));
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
    element("summary", { text: vl(234) }), ui.previewOptions);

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
    element("label", { htmlFor: "rs-detail-scale", text: vl(235) }),
    ui.detailScale, element("div", { className: "rs-detail-scale-labels", "aria-hidden": "true" },
      ...detailSizeLabels.map((_,i) => element("span", { text:vl(68+i) }))), ui.detailSizeState,
    element("p", { className: "rs-panel-message",
      text: vl(236) }),
    element("p", { className: "rs-panel-message",
      text: vl(237) }));
  ui.previewNotice = element("p", { className: "rs-panel-message" });
  const previewControls = element("div", {}, ui.detailControls, ui.previewNotice);
  updatePreviewControls();

  ui.allOff = button(vl(22), watch(toggleAll));
  ui.finishText = element("span", { text: vl(9) });
  const heading = element("div", { className:"vf-post-title", id:"vf-post-title" },
    element("span", { className:"rs-sparkle", text:"✦", "aria-hidden":"true" }), ui.finishText);
  const postButton = { className:"rs-primary rs-accent", disabled:true };
  ui.autoHires = button(vl(468), watch(() => finish(null, true)), postButton);
  ui.finish = button(vl(469), watch(() => finish()), { ...postButton, title:vl(160) });
  ui.cancelFinish = button(vl(10), watch(stopPostProcessing), { ...postButton, "data-stopping":"true" });
  const postActions = element("div", { className:"vf-post-actions rs-run-actions", role:"group",
    "aria-labelledby":"vf-post-title" }, ui.autoHires, ui.finish, ui.cancelFinish);
  renderFinishButton();
  ui.storageLocation = element("p", { className: "rs-panel-message rs-storage-location", tabIndex: 0 });
  // Translate only the caption so changing languages keeps the selection mark.
  const storageButton = (id, action) => {
    const control = button("", action);
    vfMark(control, id);
    control.append(element("span", { className: "rs-storage-check", text: "✓", "aria-hidden": "true" }),
      element("span", { text: vl(id) }));
    return control;
  };
  ui.chooseResultsFolder = storageButton(17, watch(() => selectFolder("results")));
  ui.useTemp = storageButton(18, useComfyTemp);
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
  const resultStorage = element("section", { className: "rs-result-storage" },
    element("div", { className: "rs-storage-actions" }, element("h2", { text: vl(238), title: vl(238) }),
      ui.chooseResultsFolder, ui.useTemp),
    element("div", { className: "rs-storage-details" }, ui.storageLocation,
      label(vl(239), ui.resumeHistory)));
  ui.header.insertBefore(resultStorage, ui.close);
  on(ui.image,"load",()=>renderRisk());
  on(dialog,"change",()=>queueMicrotask(()=>renderRisk()));
  const captureHint = element("p", { className: "rs-panel-message",
    text: vl(240) });
  const panel = element("aside", { className: "rs-panel" }, ui.target,
    element("section", {},
      element("h2", { text: vl(241) }), ui.features, ui.panelMessage, ui.allOff),
    element("section", {}, label(vl(210), ui.live), ui.previewSettings, previewControls),
    restorePanel);
  const footer = element("div", { className: "rs-footer" },
    element("div", { className: "rs-modes" }, ui.restoreTab, ui.generatedTab, ui.resultTab), comparison);
  const parameters = makeParameterControls();
  ui.capture.title = captureHint.textContent;
  ui.capture.classList.add("rs-accent");
  parameters.panel.append(generationPanel);
  ui.risk = element("section", {className:"vf-risk"});
  ui.detailPanel = element("aside", {className:"vf-editor"});
  ui.detailToggle = button(vl(26), () => {
    const folded = ui.workspace.classList.toggle("vf-folded");
    ui.detailToggle.setAttribute("aria-expanded", String(!folded));
  }, {"aria-expanded":"true", title:vl(242)});
  ui.imageTools.append(ui.detailToggle);
  const actions = element("div",{className:"vf-actions rs-run-actions"}, heading, postActions, ui.capture);
  const selectors = element("div", { className: "rs-selectors" }, parameters.checkpoint, makeStylePicker());
  const viewBar = element("div", { className: "rs-view-bar" }, selectors, ui.imageTools);
  const controls = element("div", { className: "rs-controls" }, parameters.panel, panel, actions,ui.risk,ui.detailPanel);
  ui.workspace = element("div", { className: "rs-workspace" }, viewBar, stage, controls, galleryControls, footer, makeMainEditor(parameters.checkpoint));

  const contextAction = (words, fn) => button(words, watch(async () => { closeContextMenu(); await fn(); }));
  ui.menu = element("div", { className: "rs-context", hidden: true },
    contextAction(vl(46), saveImage),
    contextAction(vl(47), copyImage),
    contextAction(vl(48), () => {
      if (!inspect) toggleInspect(true);
      fitToPixels();
    }),
    contextAction(vl(49), showMetadata));
  ui.infoText = element("pre");
  ui.info = element("dialog", { className: "rs-info", "aria-label": vl(49) },
    ui.infoText, button(vl(50), () => ui.info.close()));
  ui.historyConfirm = element("dialog", { className: "rs-info rs-history-confirm",
    "aria-label": vl(243) },
    element("p", { text: vl(244) }),
    element("div", {},
      button(vl(51), () => ui.historyConfirm.close(), { autofocus: true }),
      button(vl(52), () => { ui.historyConfirm.close(); disableHistoryResume(); })));
  dialog.append(ui.header, ui.workspace, ui.menu, ui.info, ui.historyConfirm);

  on(dialog, "click", event => {
    if (!ui.menu.contains(event.target)) closeContextMenu();
    if (!ui.previewSettings.contains(event.target) && !event.target.closest?.(".vf-language")) ui.previewSettings.open = false;
  });
  on(dialog, "cancel", event => {
    // A file input also emits a bubbling cancel when its picker is dismissed.
    if (event.target !== event.currentTarget) return;
    if (ui.info.open || ui.historyConfirm.open) return;
    event.preventDefault();
    if (!ui.menu.hidden) closeContextMenu();
    else if (inspect) toggleInspect(false);
    else if (!ui.mainEditor.panel.hidden) showMainEditor(false);
    else closeStudio();
  });
  on(dialog, "keydown", event => {
    if (event.target.closest?.(".vfs-window") || event.target.closest?.(".vf-style-dialog") || ui.info.open || ui.historyConfirm.open || event.target.matches("input, textarea, select") ||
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
  void vfStartSupport();
  void refreshShelf(true);
  void queryMemory().then(m=>{if(dialog.open){memorySample=m;renderRisk()}});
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

let stopBatchLabel = t(7);
let stopBatchHint = t(245);
const toolbarButtons = [
  ["restore", t(218), t(246),
    "pi-refresh", watch(event => runRestore(true, event?.currentTarget?.parentElement?.querySelector(":scope > .vf-toolbar-count")))],
  ["previous", "", t(247),
    "pi-angle-left", toolbarAction(() => moveCanvasPage(-1))],
  ["next", "", t(248),
    "pi-angle-right", toolbarAction(() => moveCanvasPage(1))],
  ["finish", "", t(249),
    "pi-sparkles", toolbarAction(finishOnCanvas)],
  ["original", t(81), t(250),
    "pi-external-link", toolbarAction(openCanvasOriginal)],
  ["stop-current", t(251), t(252),
    "pi-stop", watch(() => stopGeneration(false, true))],
  ["stop-batch", t(253), stopBatchHint,
    "pi-stop-circle", watch(() => stopGeneration(true, true))],
  ["panel", `Visual Finisher · v${VERSION}`, t(254),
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
  function markStops(container) {
    const group = toolbarGroup();
    for (const control of container.querySelectorAll(":scope > .vf-toolbar-stop-current, :scope > .vf-toolbar-stop-batch")) {
      control.hidden = !group;
      control.disabled = !group || Boolean(group.cancelling || group.stoppingId) ||
        (control.classList.contains("vf-toolbar-stop-current") && !currentJobId(group));
    }
  }
  refreshStopButtons = () => {
    for (const container of document.querySelectorAll(selector)) {
      markStops(container);
      markOutline(container);
    }
  };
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
      markStops(container);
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
  beforeRegisterNodeDef(_type, definition) {
    if (["FaceDetailer","UltralyticsDetectorProvider"].includes(definition?.name) && definition.input)
      detailDefinitions.set(definition.name,definition.input);
  },
  beforeConfigureGraph(data) {
    initializeExampleSeeds(data);
    loadOptional(data);
  },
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
    on(document, "input", useEditedCanvasPrompt, true);
    on(document, "compositionend", useEditedCanvasPrompt, true);
    void vfConnect();
    api.addEventListener("notification",({detail})=>vfCanvasNotice(detail));
    const css = new URL("./studio.css", import.meta.url);
    css.searchParams.set("v", VERSION + "-detail8");
    const stylesheet = element("link", { rel: "stylesheet", href: css.href });
    trackCanvasSubmissions();
    styleActionBar(stylesheet);
    document.head.append(stylesheet);
    api.addEventListener("graphChanged", () => {
      toolboxRevision++;
      refreshStopButtons();
      if (dialog?.open) refreshWorkflow();
    });
    api.addEventListener("reconnecting", () => {
      canvasLookup = null;
      reconnecting = true;
      captureBatch?.finish(false);
      refreshStopButtons();
      if (dialog?.open && gallery === "results") {
        closeContextMenu();
        if (ui.info.open) ui.info.close();
  for(const box of [ui.shelfUI?.entry,ui.shelfUI?.manager,ui.shelfUI?.fixed])if(box?.open)box.close();
        renderGallery();
      }
    });
    api.addEventListener("reconnected", watch(async () => {
      void recoverGeneration();
      void pruneNativeBatches();
      if (!ui) {
        reconnecting = false;
        refreshStopButtons();
        return;
      }
      await sessionRequest?.catch(() => {});
      await refreshServerSession();
      refreshStopButtons();
      renderGallery();
      if (dialog.open) {
        void followCanvas();
        await restoreSavedHistory();
      }
    }));
    // ComfyUI also emits the very same Blob as b_preview after the tagged event.
    // Reject its untagged copy even when the tagged frame belonged to another job.
    const taggedPreviews = new WeakSet();
    api.addEventListener("b_preview_with_metadata", ({ detail }) => {
      if ((!generation && !canvasActivity) || !(detail?.blob instanceof Blob)) return;
      taggedPreviews.add(detail.blob);
      generationPreview(detail.blob, detail);
    });
    api.addEventListener("b_preview", ({ detail }) => {
      if ((generation || canvasActivity) && detail instanceof Blob && !taggedPreviews.has(detail)) generationPreview(detail);
    });
    api.addEventListener("executing", ({ detail }) => generationNodeBoundary(detail));
    for (const type of ["execution_start", "execution_cached", "progress", "progress_state", "executed",
      "execution_success", "execution_error", "execution_interrupted"]) {
      api.addEventListener(type, ({ detail }) => {
        if (type==="execution_error") vfCanvasNotice(detail,true);
        rememberCanvasEvent(type, detail);
        nativeBatchEvent(type, detail);
        generationEvent(type, detail);
      });
    }
    api.addEventListener("status", ({ detail }) => {
      if (detail?.exec_info?.queue_remaining === 0) {
        void recoverGeneration();
        void pruneNativeBatches();
      }
    });
    api.addEventListener("executed", () => {
      if (dialog?.open && !job) setTimeout(() => {
        if (dialog.open && !job) renderGallery();
      }, 0);
    });
  },
});

// Accept a previously saved four-slot graph without silently changing it.
function detailChain(prompt,target,info) {
  if(!prompt || !target?.boundary) return null;
  const feature=featureStates(prompt,target,info).find(f=>f.key==="detailer");
  if(feature?.switches.length!==1) return null;
  const root=feature.switches[0].id, gate=prompt[root].inputs;
  let id=gate.on_true?.[0];
  if(prompt[id]?.class_type==="FaceDetailer") return {root,single:id};
  const slots=[];
  while(id!==gate.on_false?.[0] && slots.length<DETAIL_SLOTS){
    const sw=prompt[id];
    if(sw?.class_type!=="RestoreStudioDetailSwitch") return null;
    const face=sw.inputs.on_true?.[0], node=prompt[face];
    if(node?.class_type!=="FaceDetailer") return null;
    const detector=node.inputs.bbox_detector?.[0], text=node.inputs.positive?.[0];
    if(prompt[detector]?.class_type!=="UltralyticsDetectorProvider" ||
       prompt[text]?.class_type!=="RestoreStudioDetailPrompt" ||
       node.inputs.negative?.[0]!==text || !Array.isArray(sw.inputs.on_false) ||
       node.inputs.image?.[0]!==sw.inputs.on_false[0] || node.inputs.image?.[1]!==sw.inputs.on_false[1]) return null;
    slots.unshift({gate:id,face,detector,text});
    id=sw.inputs.on_false[0];
  }
  if(id!==gate.on_false?.[0] || ![4,DETAIL_SLOTS].includes(slots.length) ||
     new Set(slots.flatMap(s=>Object.values(s))).size!==slots.length*4) return null;
  return {root,slots};
}

// Extend the existing validated connection patch, so a failed wire rolls back all slots.
function expandDetails(g,original,outputId,patch,info) {
  const prompt=structuredClone(original);
  for(const [id,type] of patch.added) prompt[id]={class_type:type,inputs:{}};
  for(const [id,entries] of patch.edits) Object.assign(prompt[id].inputs,Object.fromEntries(entries));
  const target=discover(prompt).find(t=>t.id===outputId);
  const chain=detailChain(prompt,target,info);
  const error=()=>{throw new Error(t(255))};
  const start=chain?.slots?.length??0;
  if(!chain?.single && start!==4) error();
  const {root}=chain, single=chain.single??chain.slots[0].face;
  const source={...prompt[single].inputs}, detector=source.bbox_detector?.[0];
  if(start){
    // The first slot has dedicated conditioning. New slots must fall back
    // to the main inputs, never to the first detailer's private text.
    const base=prompt[chain.slots[0].text].inputs;
    source.positive=base.positive;
    source.negative=base.negative;
  }
  const model=prompt[detector]?.inputs.model_name;
  if(prompt[detector]?.class_type!=="UltralyticsDetectorProvider" || typeof model!=="string" ||
     !["model","positive","negative","image","clip","vae"].every(k=>Array.isArray(source[k])) ||
     JSON.stringify(source.image)!==JSON.stringify(prompt[root].inputs.on_false)) error();
  const shared=sharedInputs(original,outputId);
  const protectedIds=start?[root,...chain.slots.flatMap(s=>Object.values(s))]:[root,single,detector];
  if(protectedIds.some(id=>shared.has(id))) error();
  const nodes=g.serialize().nodes;
  const right=Math.max(0,...nodes.map(n=>n.pos[0]+n.size[0]))+(start?95:100);
  const left=Math.max(right,Number(g.extra?.vf_detail_origin?.[0])||0);
  patch.boxes=new Map();
  // In Lite the master switch is new too. Reuse the vacant Advanced position
  // if the user has not placed a node there.
  if(patch.added.has(root) && SUPPORTED_WORKFLOW_VERSIONS.includes(g.extra?.visual_finisher_version) &&
     nodes.every(({pos:[x,y],size:[w,h]})=>x+w<=1798 || x>=2083 || y+h<=1997 || y>=2199))
    patch.boxes.set(root,[1798,2027,285,142]);
  function edit(id,obj){
    if(!patch.edits.has(id)) patch.edits.set(id,new Map());
    for(const [k,v] of Object.entries(obj)) patch.edits.get(id).set(k,v);
  }
  function add(type,title,box,inputs){
    if(!info?.[type]) throw new Error(installationHint([type]));
    const id="vf-detail-"+patch.added.size;
    if(prompt[id]) error();
    patch.added.set(id,type);
    patch.titles.set(id,title);
    patch.boxes.set(id,box);
    edit(id,inputs);
    return id;
  }
  const faceInput=info?.FaceDetailer?.input;
  const guide=detailGuideDefault((faceInput?.required?.guide_size??faceInput?.optional?.guide_size)?.[1]);
  let image=start?prompt[root].inputs.on_true:source.image;
  for(let i=start;i<DETAIL_SLOTS;i++){
    const col=(i%2)+2*Math.floor((i-start)/4);
    const x=left+col*960,y=40+Math.floor((i%4)/2)*1480, name="ADetailer "+(i+1)+" · ";
    const detBox=[x,y,380,85], faceBox=[x,y+160,380,1240];
    const det=i?add("UltralyticsDetectorProvider",name+"Detector",detBox,i>=4?{}:{model_name:model}):detector;
    const text=add("RestoreStudioDetailPrompt",name+"Positive / Negative",[x+430,y,435,1060],
      {clip:source.clip,positive:source.positive,negative:source.negative});
    const fields={image,model:source.model,clip:source.clip,vae:source.vae,positive:[text,0],negative:[text,1],bbox_detector:[det,0]};
    const face=i?add("FaceDetailer",name+"FaceDetailer",faceBox,i>=4?fields:{...fields,seed:randomSeedValue(),steps:20,cfg:7,
      sampler_name:"euler_ancestral",scheduler:"karras",denoise:0.5,bbox_dilation:15}):single;
    if(!i){
      edit(face,{positive:fields.positive,negative:fields.negative});
      if(patch.added.has(face)){
        patch.boxes.set(face,faceBox);
        patch.boxes.set(det,detBox);
        patch.titles.set(face,name+"FaceDetailer");
        patch.titles.set(det,name+"Detector");
      }
    }
    // Keep every existing slot as configured, including a reused single detailer.
    if(patch.added.has(face)) edit(face,{sampler_name:FACE_BASE.sampler_name,scheduler:FACE_BASE.scheduler,
      ...(guide!==undefined?{guide_size:guide}:{})});
    const gate=add("RestoreStudioDetailSwitch",name+"On / Off",[x+430,y+1140,435,170],
      {enabled:i===0,on_false:image,on_true:[face,0],mask:[face,3]});
    image=[gate,0];
  }
  edit(root,{on_true:image});
  return patch;
}

async function upgradeDetails() {
  const ctx=context;
  if(!ctx || connecting || connectionBusy()) return;
  if(ui.slotEditor?.drafts.some(d=>d.size))
    throw new Error(t(256));
  connecting=true;
  try {
    const g=ctx.graph, revision=g._version;
    const {output}=await app.graphToPrompt(g);
    if(!dialog.open || g!==graph() || workflowKey()!==ctx.workflowKey || context!==ctx ||
       revision!==g._version || connectionBusy() || ui.slotEditor?.drafts.some(d=>d.size)) return;
    const patch=expandDetails(g,output,ctx.target.id,{added:new Map(),edits:new Map(),titles:new Map()},objectInfo);
    applyConnection(g,patch,output);
    showStatus(t(257));
  } finally { connecting=false; await refreshWorkflow(); }
}

const detailLabels={"guide_size":287,"max_size":288,"guide_size_for":289,"steps":290,"cfg":291,"denoise":292,"cycle":293,"seed":294,"sampler_name":295,"scheduler":296,"force_inpaint":297,"feather":298,"noise_mask":299,"bbox_threshold":300,"bbox_dilation":301,"bbox_crop_factor":302,"drop_size":303,"sam_detection_hint":304,"sam_dilation":305,"sam_threshold":306,"sam_bbox_expansion":307,"sam_mask_hint_threshold":308,"sam_mask_hint_use_negative":309,"inpaint_model":310,"noise_mask_feather":311,"tiled_encode":312,"tiled_decode":313,"wildcard":314,"positive_text":315,"negative_text":316,"model_name":317,"enabled":318,"control_after_generate":319};
function slotFields(slot){
  const fields=new Map();
  for(const [role,id] of Object.entries(slot)){
    const node=outputNode(context.graph,id), record=context.prompt[id];
    if(!node || (node.comfyClass??node.type)!==record?.class_type || (node.mode??0)!==0) return null;
    const schema=objectInfo?.[record.class_type]?.input;
    const config={...schema?.required,...schema?.optional};
    for(const widget of node.widgets??[]){
      const field=widget.name;
      if(isSamplingField(field)) continue; // Each detailer owns its canvas settings.
      if(!Object.hasOwn(detailLabels,field) && !(role==="face" && config[field])) continue;
      if(!["number","string","boolean"].includes(typeof widget.value)) continue;
      const def=config[field], spec=def?.[1]??{};
      const values=Array.isArray(def?.[0])?def[0]:spec.options??widget.options?.values;
      const choices=Array.isArray(values)?values:field==="control_after_generate"?["fixed","randomize","increment","decrement"]:null;
      const linked=node.inputs?.some(input=>input.name===field && input.link!=null);
      fields.set(field,{node,widget,id,field,inputs:record.inputs,linked,choices,spec,initial:widget.value,
        integer:def?.[0]==="INT",defaultValue:field==="control_after_generate"?"randomize":spec.default??choices?.[0]});
    }
  }
  return fields;
}
function saveSlot(editor,index){
  if(editor!==ui.slotEditor || connectionBusy() || connecting || graph()!==editor.graph ||
    workflowKey()!==editor.workflow || context?.target?.id!==editor.target) return;
  const slot=detailChain(context.prompt,context.target,objectInfo)?.slots?.[index];
  if(!slot || JSON.stringify(slot)!==JSON.stringify(editor.slots[index])) return;
  const current=slotFields(slot), draft=editor.drafts[index], changes=[];
  const shared=sharedInputs(context.prompt,editor.target);
  const stale=t(258);
  for(const [field,{value,initial}] of draft){
    const control=current?.get(field);
    if(!control || !Object.is(control.widget.value,initial) || control.linked || shared.has(control.id)) throw new Error(stale);
    const {choices,spec,integer}=control;
    if((choices && !choices.includes(value)) || (typeof value==="number" &&
       (!Number.isFinite(value) || (integer && !Number.isSafeInteger(value)) || value<spec.min || value>spec.max)))
      throw new Error(t(259)+" · "+field);
    changes.push({...control,value});
  }
  const selected=k=>draft.get(k)?.value??current.get(k)?.widget.value;
  const models=modelOptions(objectInfo,"UltralyticsDetectorProvider");
  if(selected("enabled") && !models.includes(selected("model_name"))) throw new Error(modelHint("UltralyticsDetectorProvider"));
  if(selected("control_after_generate")==="randomize" && current.get("seed") && !current.get("seed").linked &&
      draft.has("control_after_generate")){
    changes.push({...current.get("seed"),value:randomSeedValue()});
  }
  if(changes.length){
    const snapshot=structuredClone(editor.graph.serialize());
    withCanvasUndo(()=>{
      try { writeGraphWidgets(changes);
        for(const {widget,value} of changes) if(widget.value!==value) throw new Error(stale);
      } catch(error){editor.graph.configure(snapshot);throw error}
    });
  }
  draft.clear();
  editor.signature="";
  renderControls();
  showStatus(t(260,index+1));
}
function markCurrentSlot(stage){
  if(!ui?.slotEditor) return;
  const current=ui.slotNumbers?.get(stage?.id);
  ui.detailPanel.querySelectorAll("nav button").forEach((tab,i)=>tab.dataset.current=String(current===i+1));
}
function resetSlotReport(){
  if(!ui) return;
  ui.maskMessage="";ui.vfMasks=[];
  if(ui.maskLabel) ui.maskLabel.textContent="";
  markCurrentSlot(null);
}
function detailResult(data){
  const n=ui?.slotNumbers?.get(String(data?.node));
  if(!n || !ui.maskLabel || data.output?.vf_mask?.[0]!==false) return;
  (ui.vfMasks??=[]).push([261,n]);
  ui.maskMessage=[ui.maskMessage,t(261,n)].filter(Boolean).join(" · ");
  ui.maskLabel.textContent=ui.maskMessage;
}
// Browsers without native content sizing need the wrapped height after layout.
function watchPromptSizes(body, prompts, bounded = false) {
  if (!prompts.length || globalThis.CSS?.supports?.("field-sizing", "content")) return {observer:null,refit() {}};
  const fit = field => {
    if (!field.clientWidth) return;
    const top = body.scrollTop;
    field.style.overflowY = "hidden";
    field.style.height = "auto";
    const border = field.offsetHeight - field.clientHeight;
    const expand = () => { field.style.height = (field.scrollHeight + border + 1) + "px"; };
    expand();
    // The outer panel can acquire a scrollbar and wrap the text one line further.
    if (field.scrollHeight > field.clientHeight) expand();
    if (bounded || field.scrollHeight > field.clientHeight) field.style.overflowY = "auto";
    body.scrollTop = top;
  };
  for (const field of prompts) {
    on(field, "input", () => fit(field));
    fit(field);
  }
  // Watch width only. A height change from fitting must not trigger another fit.
  const widths = new WeakMap();
  const observer = new ResizeObserver(entries => {
    for (const {target, contentRect} of entries) {
      if (widths.get(target) === contentRect.width) continue;
      widths.set(target, contentRect.width);
      // Fit after the resize notification finishes, when scrollbars have settled.
      if (contentRect.width) requestAnimationFrame(()=>fit(target));
    }
  });
  for (const field of prompts) observer.observe(field);
  return {observer, refit:() => prompts.forEach(fit)};
}

function renderSlots(locked){
  const box=ui.detailPanel, prompt=context?.prompt, target=context?.target;
  function replaceEditor(...children) {
    ui.promptObserver?.disconnect();
    ui.promptObserver = null;
    box.replaceChildren(...children);
  }
  const chain=detailChain(prompt,target,objectInfo);
  const title=vl(26);
  if(!chain?.slots){
    ui.vfUpdateSlot=null;ui.slotEditor=null;ui.slotNumbers=new Map();
    if(box.dataset.mode===String(chain?.single??"off")+locked) return;
    box.dataset.mode=String(chain?.single??"off")+locked;
    replaceEditor(element("header",{text:title}),element("div",{className:"vf-slot"},
      ...(chain?.single?[button(vl(27),watch(upgradeDetails),{disabled:locked})]:
      [element("p",{text:vl(262)})])));
    return;
  }
  box.dataset.mode="slots";
  const {slots}=chain;
  ui.slotNumbers=new Map(slots.flatMap((s,i)=>[[s.face,i+1],[s.gate,i+1]]));
  const key=JSON.stringify(slots);
  let e=ui.slotEditor;
  if(!e || e.graph!==context.graph || e.workflow!==context.workflowKey || e.target!==target.id || e.key!==key){
    resetSlotReport();
    e=ui.slotEditor={key,slots,graph:context.graph,workflow:context.workflowKey,target:target.id,index:0,
      drafts:slots.map(()=>new Map()),scroll:slots.map(()=>0)};
  }
  const i=e.index,draft=e.drafts[i],fields=slotFields(slots[i]);
  if(!fields){replaceEditor(element("p",{text:vl(263)}));e.signature="";return}
  const enabled=slots.map(s=>prompt[s.gate].inputs.enabled);
  const master=prompt[chain.root].inputs.enabled;
  const signature=JSON.stringify([locked,i,master,enabled,[...fields].map(([k,c])=>[k,c.initial,c.linked,c.choices])]);
  if(e.signature===signature) return;
  e.signature=signature;
  ui.vfUpdateSlot=()=>{checkDetector();update();tabs.forEach((tab,j)=>tab.title=t(26)+" "+(j+1))};
  const chosen=k=>draft.get(k)?.value??fields.get(k)?.initial;
  const body=element("div",{className:"vf-slot"});
  const detectorChoices=fields.get("model_name")?.choices;
  const detectorUnavailable=()=>detectorChoices && !detectorChoices.includes(chosen("model_name"));
  const notice=element("small");
  let useSwitch;
  function checkDetector(){
    const missing=Boolean(detectorUnavailable());
    notice.hidden=!missing;
    notice.textContent=missing?detectorHint(chosen("model_name")):"";
    if(useSwitch) useSwitch.disabled=locked||fields.get("enabled").linked||(missing&&!chosen("enabled"));
  }
  if(detectorChoices) body.append(notice);
  const status=element("small");
  ui.maskLabel=element("div",{className:"vf-mask",role:"status",text:ui.maskMessage??""});
  const tabs=slots.map((slot,j)=>button(String(j+1),()=>{
    e.scroll[i]=body.scrollTop;e.index=j;renderSlots(connecting||connectionBusy());
  },{"aria-pressed":String(i===j),title:title+" "+(j+1)}));
  function update(){
    tabs.forEach((tab,j)=>{
      tab.dataset.on=String(e.drafts[j].get("enabled")?.value??enabled[j]);
      tab.textContent=String(j+1)+(e.drafts[j].size?" *":"");
    });
    status.textContent=(master?enabled.filter(Boolean).length:0)+" / "+slots.length+
      (master?"":" · "+t(264));
  }
  function set(c,v){
    if(Object.is(c.initial,v)) draft.delete(c.field);
    else draft.set(c.field,{value:v,initial:draft.get(c.field)?.initial??c.initial});
    update();
  }
  const prompts=[];
  const used=new Set();
  function input(k){
    used.add(k);
    const c=fields.get(k);
    if(!c) return "";
    const v=chosen(k), bool=typeof c.initial==="boolean", numeric=typeof c.initial==="number";
    const caption=(detailLabels[k]?vl(detailLabels[k]):k.replaceAll("_"," "));
    let el;
    if(bool) el=element("input",{type:"checkbox",checked:v});
    else if(c.choices){
      el=element("select",{},...[...new Set([v,...c.choices])].map(value=>element("option",{value,text:k==="control_after_generate" && Object.hasOwn(VF_SEED_MODES,value)?vl(VF_SEED_MODES[value]):String(value)})));
      el.value=v;
    }else if(k.endsWith("_text")||k==="wildcard"){
      el=element("textarea",{value:v,placeholder:vl(265)});
      if(k==="positive_text" || k==="negative_text"){
        el.className="vf-prompt";
        prompts.push(el);
      }
    }else {
      el=element("input",{type:numeric?"number":"text",value:v});
      if(numeric){
        el.step=c.integer?"1":"any";
        for(const x of ["min","max"]) if(c.spec[x]!=null) el[x]=c.spec[x];
      }
    }
    el.disabled=locked||c.linked;
    el.dataset.field=k;
    if(k==="enabled") {useSwitch=el;checkDetector()}
    if(c.linked) vfBind(el,"title",266);
    el.title=c.linked?t(266):k;
    const change=()=>{
      set(c,bool?el.checked:numeric?el.valueAsNumber:el.value);
      if(k==="model_name" || k==="enabled") checkDetector();
      if(k==="control_after_generate"){
        const seed=body.querySelector('[data-field="seed"]');
        if(seed) seed.disabled=locked||fields.get("seed").linked||el.value==="randomize";
      }
    };
    if(k==="seed" && chosen("control_after_generate")==="randomize") el.disabled=true;
    on(el,"input",change);on(el,"change",change);
    return label(caption,el);
  }
  const group=(name,keys)=>element("details",{open:e.open?.includes(String(name.vfId))??false},element("summary",{text:name}),...keys.map(input));
  const pair=keys=>element("div",{className:"vf-pair"},...keys.map(input));
  const actions=element("footer",{className:"vf-slot-actions"});
  body.append(input("enabled"),input("model_name"),actions,input("positive_text"),input("negative_text"),
    input("force_inpaint"),pair(["guide_size","max_size","steps","denoise","cfg","cycle"]),
    group(vl(194),["control_after_generate","seed"]),
    group(vl(268),["guide_size_for","bbox_threshold","bbox_dilation","bbox_crop_factor","drop_size","noise_mask","feather","noise_mask_feather"]));
  const extra=[...fields.keys()].filter(k=>!used.has(k));
  if(extra.length) body.append(group(vl(269),extra));
  const redraw=()=>{
    e.scroll[i]=body.scrollTop;e.open=[...body.querySelectorAll("details[open] summary")].map(n=>n.dataset.vfI18n);
    e.signature="";renderSlots(locked);
  };
  const defaults=button(vl(29),()=>{
    for(const [k,c] of fields){
      if(c.linked || ["enabled","model_name","seed"].includes(k)) continue;
      const value=detailReset(k,c,i,slots.length);
      if(value!==undefined) set(c,value);
    }
    redraw();
  },{disabled:locked});
  const cancel=button(vl(30),()=>{draft.clear();redraw()},{disabled:locked});
  const apply=button(vl(31),watch(()=>saveSlot(e,i)),{className:"rs-primary",disabled:locked});
  actions.append(defaults,cancel,apply);
  replaceEditor(element("header",{},element("div",{className:"vf-line"},element("strong",{text:title}),status),
    element("nav",{},...tabs),...(slots.length===4?
      [button(vl(28),watch(upgradeDetails),{disabled:locked,className:"vf-add-slots"})]:[])),body,ui.maskLabel);
  ui.promptObserver = watchPromptSizes(body,prompts).observer;
  body.scrollTop=e.scroll[i];update();
}

// Conservative review bands, not an estimate of actual memory consumption.
// They never resize an image or override the user's generation settings.
let memorySample=null, preflighting=false;
let riskTitles=[t(270),t(271),t(272),t(273)];
const riskColors=["#ffffff","#69e89d","#ffab54","#ff6969"];
function riskBand(pixels,batch,device){
  const load=pixels*batch;
  if(!Number.isFinite(load)||load<=0) return 2;
  let band=load>=4096**2?3:load>=3072**2?2:load>=2048**2?1:0;
  if(device){
    const gib=2**30, capacity=device.total/gib, free=device.free/gib;
    if(capacity<=8 && load>=2048**2) band=Math.max(2,band);
    if(capacity<=16 && load>=3072**2) band=3;
    if(free<2) band=Math.max(2,band);
    if(free<1 && load>=2048**2) band=3;
  }
  return band;
}
function estimateResolution(prompt,target,source=null,device=null){
  if(!prompt||!target) return null;
  const post=source!==null;
  const params=parameterSources(prompt,target);
  const read=k=>prompt[params[k]?.id]?.inputs[params[k]?.field];
  const w=post?source.width:read("width"),h=post?source.height:read("height");
  const batch=post?1:prompt[batchSizeNode(prompt,target)]?.inputs?.batch_size??1;
  let width=w,height=h,unknown=![w,h,batch].every(n=>Number.isSafeInteger(n)&&n>0);
  const factors=[];
  const base=target.boundary?new Set(ancestors(prompt,target.boundary,new Set(),activeInputs)):new Set();
  for(const id of ancestors(prompt,target.id,new Set(),activeInputs)){
    if(base.has(id)) continue;
    const {class_type:type,inputs:x}=prompt[id];
    if(["ImageScaleBy","UltimateSDUpscale","LatentUpscaleBy"].includes(type)){
      const scale=type==="UltimateSDUpscale"?x.upscale_by:x.scale_by;
      if(!Number.isFinite(scale)||scale<=0){unknown=true;continue}
      factors.push(scale);
      width=Math.round(width*scale);height=Math.round(height*scale);
    }else if(type==="ImageScale" && x.width>0 && x.height>0){
      width=x.width;height=x.height;
    }else if(/UpscaleWithModel|^ImageScale$|^LatentUpscale$|^ImageResize/.test(type)) unknown=true;
  }
  if(!Number.isSafeInteger(width*height)||width<=0||height<=0) unknown=true;
  const pixels=unknown?null:width*height;
  return {post,w,h,width,height,factors,batch,pixels,band:riskBand(pixels,batch,device),device};
}
function measure(prompt,target,source=null,device=memorySample){
  try{return estimateResolution(prompt,target,source,device)}catch{return null}
}
async function queryMemory(){
  try{
    const stats=await request("/system_stats",{signal:AbortSignal.timeout(2500)});
    const d=stats.devices?.find(d=>d.type!=="cpu"&&d.vram_total>0&&Number.isFinite(d.vram_free)&&d.vram_free>=0);
    return d?{free:d.vram_free,total:d.vram_total}:null;
  }catch{return null}
}
function resolutionText(r){
  const input=r.w&&r.h?r.w+" × "+r.h:"—";
  const output=r.pixels?r.width+" × "+r.height:t(274);
  return [input,output,r.pixels?r.pixels.toLocaleString(vfLocale)+" "+t(275):"—"];
}
function memoryText(device){
  const gb=v=>(v/2**30).toFixed(1);
  return device?gb(device.free)+" / "+gb(device.total)+" GiB":t(276);
}
function renderRisk(){
  if(!ui?.risk) return;
  const box=ui.risk, file=displayedFile(), img=ui.image;
  const post=!!file && ui.riskMode!=="generate";
  const dims=post?(img.complete && img.naturalWidth?{width:img.naturalWidth,height:img.naturalHeight}:{}):null;
  const r=(post && job?.estimate) || measure(context?.prompt,context?.target,dims);
  const signature=JSON.stringify([r,post,!!file]);
  if(box.dataset.render===signature) return;
  box.dataset.render=signature;
  const line=(a,b)=>element("div",{},element("span",{text:a}),element("span",{text:b}));
  const choose=(name,mode,active)=>button(name,()=>{ui.riskMode=mode;renderRisk()},
    {"aria-pressed":String(active),disabled:mode==="post"&&!file});
  const data=r?resolutionText(r):["—","—","—"];
  box.style.setProperty("--vf-level",riskColors[r?.band??0]);
  box.replaceChildren(element("div",{},choose(vl(53),"generate",!post),
    choose(vl(54),"post",post),
    element("strong",{text:r?.pixels?riskTitles[r.band]:t(274)})),
    line(t(277),data[0]+" → "+data[1]),
    line(t(278),data[2]+" / "+(r?.batch??"—")),
    line(t(279),memoryText(memorySample)));
}
async function confirmResolution(r){
  if(!r) throw new Error(t(280));
  if(r.band<2) return true;
  const detail=resolutionText(r);
  const modal=element("dialog",{className:"vf-warning","aria-labelledby":"vf-risk-title"});
  const back=button(vl(55),()=>modal.close("cancel"),{autofocus:true});
  const proceed=button(vl(56),()=>modal.close("continue"),{className:"rs-primary"});
  modal.style.setProperty("--vf-level",riskColors[r.band]);
  const summary=(r.post?t(281):t(282))+" · "+detail[0]+" → "+detail[1];
  modal.append(element("h3",{id:"vf-risk-title",text:riskTitles[r.band]+" · "+t(283)}),
    element("p",{text:summary}),element("p",{text:detail[2]+" · ×"+(r.factors.join(" × ")||1)+" · "+t(284)+" · "+r.batch}),
    element("p",{text:t(285)+" · "+memoryText(r.device)}),
    element("p",{text:t(286)}),
    element("div",{className:"vf-line"},back,proceed));
  const owner=dialog?.open?dialog:document.body;
  owner.append(modal);
  vfCenter(modal);
  on(modal,"keydown",event=>event.stopPropagation());
  on(modal,"cancel",event=>event.stopPropagation());
  try{
    const reply=new Promise(res=>on(modal,"close",()=>res(modal.returnValue==="continue"),{once:true}));
    modal.showModal();back.focus();
    return await reply;
  }finally{modal.remove()}
}
function riskKey(r){return JSON.stringify([r?.w,r?.h,r?.width,r?.height,r?.batch,r?.factors,r?.pixels])}
