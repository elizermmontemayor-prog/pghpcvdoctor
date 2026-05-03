const state = {
  weightUnit: "kg",
  heightUnit: "cm",
};

const els = {
  form: document.querySelector("#patient-form"),
  name: document.querySelector("#name"),
  caseNumber: document.querySelector("#caseNumber"),
  contactNumber: document.querySelector("#contactNumber"),
  address: document.querySelector("#address"),
  diagnosis: document.querySelector("#diagnosis"),
  age: document.querySelector("#age"),
  sex: document.querySelector("#sex"),
  formDate: document.querySelector("#formDate"),
  weight: document.querySelector("#weight"),
  heightCm: document.querySelector("#heightCm"),
  heightFt: document.querySelector("#heightFt"),
  heightIn: document.querySelector("#heightIn"),
  cycleStart: document.querySelector("#cycleStart"),
  adjustmentCycle: document.querySelector("#adjustmentCycle"),
  adjustmentDate: document.querySelector("#adjustmentDate"),
  includeProcarbazine: document.querySelector("#includeProcarbazine"),
  lomustineDoseMode: document.querySelector("#lomustineDoseMode"),
  customLomustineDose: document.querySelector("#customLomustineDose"),
  customLomustineField: document.querySelector("#custom-lomustine-field"),
  generalPlan: document.querySelector("#generalPlan"),
  lomustinePrice: document.querySelector("#lomustinePrice"),
  lomustinePack: document.querySelector("#lomustinePack"),
  procarbazinePrice: document.querySelector("#procarbazinePrice"),
  procarbazinePack: document.querySelector("#procarbazinePack"),
  weightLabel: document.querySelector("#weight-label"),
  heightCmFields: document.querySelector("#height-cm-fields"),
  heightFtFields: document.querySelector("#height-ft-fields"),
  bsa: document.querySelector("#bsa"),
  formDateLabel: document.querySelector("#form-date-label"),
  totalPrice: document.querySelector("#total-price"),
  doseRows: document.querySelector("#dose-rows"),
  cycleRows: document.querySelector("#cycle-rows"),
  regimenNote: document.querySelector(".note"),
  previewSelect: document.querySelector("#preview-select"),
  preview: document.querySelector("#document-preview"),
  downloadAll: document.querySelector("#download-all"),
  loadSample: document.querySelector("#load-sample"),
  printPreview: document.querySelector("#print-preview"),
};

const peso = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  minimumFractionDigits: 2,
});

function isoDate(date) {
  return date.toISOString().slice(0, 10);
}

function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function formatDate(value, shortMonth = false) {
  const date = value instanceof Date ? value : new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: shortMonth ? "short" : "long",
    day: "2-digit",
  });
}

function numberValue(el) {
  return Number.parseFloat(el.value) || 0;
}

function roundToCaps(rawDose, capsuleMg) {
  if (!rawDose) return 0;
  return Math.max(capsuleMg, Math.round(rawDose / capsuleMg) * capsuleMg);
}

function cleanFileName(name) {
  return name.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "patient";
}

function regimenPlan(includeProcarbazine) {
  return includeProcarbazine
    ? "radiotherapy then adjuvant chemotherapy with procarbazine and lomustine every 6 weeks for 6 cycles"
    : "radiotherapy then adjuvant chemotherapy with lomustine every 6 weeks for 6 cycles";
}

function getInputs() {
  const weightKg = state.weightUnit === "kg" ? numberValue(els.weight) : numberValue(els.weight) * 0.45359237;
  const heightCm =
    state.heightUnit === "cm"
      ? numberValue(els.heightCm)
      : numberValue(els.heightFt) * 30.48 + numberValue(els.heightIn) * 2.54;
  const formDate = els.formDate.value || isoDate(new Date());
  const cycleStart = els.cycleStart.value || isoDate(new Date());

  return {
    name: els.name.value.trim(),
    caseNumber: els.caseNumber.value.trim(),
    contactNumber: els.contactNumber.value.trim(),
    address: els.address.value.trim(),
    diagnosis: els.diagnosis.value.trim(),
    age: els.age.value.trim(),
    sex: els.sex.value,
    formDate,
    weightKg,
    heightCm,
    cycleStart,
    adjustmentCycle: els.adjustmentCycle.value,
    adjustmentDate: els.adjustmentDate.value,
    includeProcarbazine: els.includeProcarbazine.checked,
    lomustineDoseMode: els.lomustineDoseMode.value,
    customLomustineDose: numberValue(els.customLomustineDose),
    generalPlan: els.generalPlan.value.trim(),
    pricing: {
      lomustinePrice: numberValue(els.lomustinePrice),
      lomustinePack: numberValue(els.lomustinePack) || 1,
      procarbazinePrice: numberValue(els.procarbazinePrice),
      procarbazinePack: numberValue(els.procarbazinePack) || 1,
    },
  };
}

function compute() {
  const input = getInputs();
  const adjustmentCycle = input.adjustmentCycle === "none" ? 0 : Number.parseInt(input.adjustmentCycle, 10);
  const hasDoseAdjustment = Boolean(adjustmentCycle && input.adjustmentDate);
  const bsa =
    input.weightKg && input.heightCm
      ? 0.007184 * input.heightCm ** 0.725 * input.weightKg ** 0.425
      : 0;
  const bsaRounded = Number(bsa.toFixed(2));
  const lomustineMgM2 =
    input.lomustineDoseMode === "specified" ? input.customLomustineDose : Number.parseFloat(input.lomustineDoseMode);
  const lomustineRaw = lomustineMgM2 * bsa;
  const procarbazineRaw = 60 * bsa;
  const lomustineDose = roundToCaps(lomustineRaw, 40);
  const procarbazineDose = input.includeProcarbazine ? roundToCaps(procarbazineRaw, 50) : 0;
  const lomustineCapsPerDose = lomustineDose / 40;
  const procarbazineCapsPerDay = input.includeProcarbazine ? procarbazineDose / 50 : 0;
  const baselineStart = new Date(`${input.cycleStart}T00:00:00`);
  const adjustedStart = hasDoseAdjustment ? new Date(`${input.adjustmentDate}T00:00:00`) : null;
  const cycles = Array.from({ length: 6 }, (_, index) => {
    const cycleNumber = index + 1;
    const day1 = hasDoseAdjustment && cycleNumber >= adjustmentCycle
      ? addDays(adjustedStart, (cycleNumber - adjustmentCycle) * 42)
      : addDays(baselineStart, index * 42);
    return {
      cycle: cycleNumber,
      lomustine: day1,
      procarbazineStart: addDays(day1, 7),
      procarbazineEnd: addDays(day1, 20),
      adjusted: hasDoseAdjustment && cycleNumber >= adjustmentCycle,
    };
  });
  const lomustineCaps = lomustineCapsPerDose * 6;
  const lomustineCapsForTwoCycles = lomustineCapsPerDose * 2;
  const procarbazineCaps = input.includeProcarbazine ? procarbazineCapsPerDay * 14 * 6 : 0;
  const lomustinePackages = Math.ceil(lomustineCaps / input.pricing.lomustinePack);
  const procarbazinePackages = input.includeProcarbazine ? Math.ceil(procarbazineCaps / input.pricing.procarbazinePack) : 0;
  const lomustineTotal = lomustinePackages * input.pricing.lomustinePrice;
  const procarbazineTotal = input.includeProcarbazine ? procarbazinePackages * input.pricing.procarbazinePrice : 0;

  return {
    ...input,
    ageSex: `${input.age}/${input.sex}`,
    bsa,
    bsaRounded,
    regimenPlan: regimenPlan(input.includeProcarbazine),
    hasDoseAdjustment,
    adjustmentCycleNumber: adjustmentCycle,
    adjustmentCycleLabel: hasDoseAdjustment ? `Cycle ${adjustmentCycle} adjusted to ${formatDate(input.adjustmentDate, true)}` : "No dose adjustment",
    lomustineMgM2,
    lomustineRaw,
    procarbazineRaw,
    lomustineDose,
    procarbazineDose,
    lomustineCapsPerDose,
    lomustineCapsForTwoCycles,
    procarbazineCapsPerDay,
    lomustineCaps,
    procarbazineCaps,
    lomustinePackages,
    procarbazinePackages,
    lomustineTotal,
    procarbazineTotal,
    total: lomustineTotal + procarbazineTotal,
    cycles,
  };
}

function updateSummary() {
  const data = compute();
  els.bsa.textContent = data.bsa ? `${data.bsaRounded.toFixed(2)} m²` : "--";
  els.formDateLabel.textContent = formatDate(data.formDate);
  els.totalPrice.textContent = peso.format(data.total);
  els.doseRows.innerHTML = `
    <tr>
      <td>Lomustine (CCNU)</td>
      <td>${data.lomustineDose} mg<br><span>${data.lomustineMgM2} mg/m²</span></td>
      <td>${data.lomustineCaps} caps total<br>${data.lomustinePackages} package(s)</td>
      <td>${peso.format(data.lomustineTotal)}</td>
    </tr>
    ${
      data.includeProcarbazine
        ? `<tr>
      <td>Procarbazine</td>
      <td>${data.procarbazineDose} mg daily</td>
      <td>${data.procarbazineCaps} caps total<br>${data.procarbazinePackages} package(s)</td>
      <td>${peso.format(data.procarbazineTotal)}</td>
    </tr>`
        : ""
    }
  `;
  els.cycleRows.innerHTML = data.cycles
    .map(
      (cycle) => `
      <tr>
        <td>Cycle ${cycle.cycle}${cycle.adjusted ? " *" : ""}</td>
        <td>${formatDate(cycle.lomustine, true)}</td>
        <td>${
          data.includeProcarbazine
            ? `${formatDate(cycle.procarbazineStart, true)} - ${formatDate(cycle.procarbazineEnd, true)}`
            : "Not included"
        }</td>
      </tr>
    `,
    )
    .join("");
  els.regimenNote.textContent = `${
    data.includeProcarbazine
      ? "PCV timing follows the source files: Lomustine on Day 1, Procarbazine on Days 8-21, repeated every 6 weeks for 6 cycles."
      : "Lomustine-only timing uses Lomustine on Day 1, repeated every 6 weeks for 6 cycles."
  }${data.hasDoseAdjustment ? ` Latest dose adjustment: ${data.adjustmentCycleLabel}; subsequent cycle dates were recalculated from that date.` : ""}`;
  els.preview.innerHTML = documents[els.previewSelect.value](data);
}

function signatureBlock() {
  return `
    <table class="signature-table">
      <tbody>
        <tr>
          <td>
        <div class="signature-name">Elizer M. Montemayor, MD, FPNA</div>
        <div>Neuro-Oncology Fellow</div>
        <div>Division of Adult Neurology</div>
        <div>Department of Neurosciences, UP-PGH</div>
          </td>
          <td>
        <div class="signature-name">Julette Marie F. Batara, MD, FPNA</div>
        <div>Neuro-Oncology Consultant</div>
        <div>Division of Adult Neurology</div>
        <div>Department of Neurosciences, UP-PGH</div>
          </td>
        </tr>
      </tbody>
    </table>
  `;
}

function protocol(data) {
  return `
    <p><strong>NAME:</strong> ${data.name}</p>
    <p><strong>DATE:</strong> ${formatDate(data.formDate)}</p>
    <p><strong>ADDRESS:</strong> ${data.address}</p>
    <p><strong>AGE/SEX:</strong> ${data.ageSex}</p>
    <p><strong>PWI:</strong> ${data.diagnosis}</p>
    <p><strong>Weight:</strong> ${data.weightKg.toFixed(1)} kg; <strong>Height:</strong> ${data.heightCm.toFixed(1)} cm; <strong>BSA:</strong> ${data.bsaRounded.toFixed(2)} m²</p>
    <h3>ADJUVANT CHEMOTHERAPY REGIMEN</h3>
    ${scheduleTable(data)}
    ${data.hasDoseAdjustment ? `<p><em>* ${data.adjustmentCycleLabel}; subsequent cycle dates adjusted.</em></p>` : ""}
    ${drugTable(data)}
    <p><strong>TOTAL PRICE FOR 6 CYCLES:</strong> ${peso.format(data.total)}</p>
    ${signatureBlock()}
  `;
}

function scheduleTable(data) {
  const rows = data.cycles
    .map((cycle) =>
      data.includeProcarbazine
        ? `
          <tr><td rowspan="2">${cycle.cycle}</td><td>Lomustine</td><td>Day 1</td><td>${formatDate(cycle.lomustine, true)}</td></tr>
          <tr><td>Procarbazine</td><td>Day 8-21</td><td>${formatDate(cycle.procarbazineStart, true)} - ${formatDate(cycle.procarbazineEnd, true)}</td></tr>
        `
        : `<tr><td>${cycle.cycle}${cycle.adjusted ? " *" : ""}</td><td>Lomustine</td><td>Day 1</td><td>${formatDate(cycle.lomustine, true)}</td></tr>`,
    )
    .join("");

  return `
    <table>
      <thead>
        <tr><th>Cycle</th><th>Chemo Agent</th><th>Days of Administration</th><th>Schedule of Chemotherapy</th></tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function drugTable(data) {
  return `
    <table>
      <thead>
        <tr>
          <th>Drugs</th><th>Dose</th><th>Px's Dose</th><th>No. of Days</th>
          <th>Drug Preparation</th><th>No. of Items</th><th>Price per Item</th><th>Total</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Lomustine (CCNU)</td>
          <td>${data.lomustineMgM2} mg/m²</td>
          <td>${data.lomustineDose} mg</td>
          <td>6</td>
          <td>40 mg/cap</td>
          <td>${data.lomustineCaps}</td>
          <td>${peso.format(data.pricing.lomustinePrice)} for ${data.pricing.lomustinePack} caps</td>
          <td>${peso.format(data.lomustineTotal)}</td>
        </tr>
        ${
          data.includeProcarbazine
            ? `<tr>
          <td>Procarbazine</td>
          <td>60 mg/m²</td>
          <td>${data.procarbazineDose} mg</td>
          <td>84</td>
          <td>50 mg/cap</td>
          <td>${data.procarbazineCaps}</td>
          <td>${peso.format(data.pricing.procarbazinePrice)} for ${data.pricing.procarbazinePack} caps</td>
          <td>${peso.format(data.procarbazineTotal)}</td>
        </tr>`
            : ""
        }
      </tbody>
    </table>
  `;
}

function endorsement(data) {
  return `
    <table>
      <tbody>
        <tr><td>Patient's Name</td><td>${data.name}</td><td>Case Number</td><td>${data.caseNumber}</td></tr>
        <tr><td>Referring Physician</td><td>Dr. Julette F. Batara</td><td>Age / Sex</td><td>${data.ageSex}</td></tr>
        <tr><td>Fellow-in-Charge</td><td>Dr. Elizer M. Montemayor</td><td>Date Referred</td><td>${formatDate(data.formDate)}</td></tr>
        <tr><td>Consultant Supervision</td><td>Dr. Julette F. Batara</td><td>Contact No.</td><td>${data.contactNumber}</td></tr>
      </tbody>
    </table>
    <h3>COMPREHENSIVE NEURO-ONCOLOGY ENDORSEMENT FORM</h3>
    <p>Height: ${data.heightCm.toFixed(1)} cm; Weight: ${data.weightKg.toFixed(1)} kg; BSA: ${data.bsaRounded.toFixed(2)} m²</p>
    <p class="subhead">Assessment</p>
    <p><strong>Diagnosis</strong></p>
    <p>${data.diagnosis}</p>
    <p class="subhead">Comprehensive Management Plan</p>
    <p><strong>General plan:</strong></p>
    <p>For ${data.regimenPlan}</p>
    <p><strong>Chemotherapy schedule:</strong></p>
    ${scheduleTable(data)}
    <p>*6-week cycles${data.hasDoseAdjustment ? `; ${data.adjustmentCycleLabel}; subsequent cycle dates adjusted` : ""}</p>
    <p><strong>Chemotherapy drugs:</strong></p>
    ${drugTable(data)}
    <p class="subhead">Chemotherapy Protocol</p>
    <p><strong>PRE-CHEMOTHERAPY</strong></p>
    <p>Do baseline CBC (check ANC), liver function tests.</p>
    <p><strong>Premedications:</strong></p>
    <p>30 min prior to Lomustine: Ondansetron 8 mg/tab, 1 tab; Dexamethasone 4 mg/tab, 3 tabs.</p>
    ${data.includeProcarbazine ? "<p>30 min prior to Procarbazine: Ondansetron 8 mg/tab, 1 tab; Dexamethasone 4 mg/tab, 1 tab every 12 hours for 3 days.</p>" : ""}
    <p><strong>CHEMOTHERAPY</strong></p>
    <p>On Day 1, give Lomustine ${data.lomustineDose} mg (40 mg/cap x ${data.lomustineCapsPerDose} caps) with 1 glass of water. Fast 4 hours before and 2 hours after intake.</p>
    ${
      data.includeProcarbazine
        ? `<p>On Days 8-21, give Procarbazine ${data.procarbazineDose} mg (50 mg/cap x ${data.procarbazineCapsPerDay} cap${data.procarbazineCapsPerDay > 1 ? "s" : ""}) once a day.</p>`
        : ""
    }
    <p><strong>MONITORING</strong></p>
    <p>Before each cycle, do CBC with platelet count, Crea, AST, ALT, total bilirubin. On Day 28, do CBC with platelet count. For cranial CT or MRI every 2 cycles (i.e., before 1st, 3rd, 5th cycle).</p>
    <p><strong>PCP PROPHYLAXIS</strong></p>
    <p>Administer Trimethoprim-sulfamethoxazole 400/80 mg tab, 1 tablet daily if lymphocyte counts drop below 1000/uL.</p>
    ${signatureBlock()}
  `;
}

function assistanceLetter(data, recipient) {
  return `
    <p class="doc-date">${formatDate(data.formDate)}</p>
    <p>${recipient}</p>
    <p>To Whom It May Concern:</p>
    <p>Respectfully endorsing my patient ${data.name}, ${data.ageSex}, currently being managed as a case of ${data.diagnosis}. They will undergo ${data.regimenPlan}.</p>
    <p>In line with this, I am kindly requesting your kind office if you can extend any form of assistance to them in the acquisition of their oral chemotherapy.</p>
    <p>Thank you very much.</p>
    <p>Sincerely,</p>
    ${signatureBlock()}
  `;
}

function lstb(data) {
  return `
    <p class="doc-date">${formatDate(data.formDate)}</p>
    <p>To Let's Save The Brain Foundation</p>
    <p>Respectfully endorsing my patient ${data.name}, ${data.ageSex}, currently being managed as a case of ${data.diagnosis}. They will undergo ${data.regimenPlan}.</p>
    <p>We are requesting your kind office to assist them in the acquisition of the following medication for two cycles of chemotherapy:</p>
    <p>Lomustine 40 mg/cap - #${data.lomustineCapsForTwoCycles} good for 2 cycles</p>
    <p>Thank you very much.</p>
    <p>Sincerely,</p>
    ${signatureBlock()}
  `;
}

function justification(data) {
  return `
    <h3>LETTER OF JUSTIFICATION</h3>
    <p>${formatDate(data.formDate)}</p>
    <p>Dr. Margarita Lat-Luna<br>Deputy Director of Fiscal Services<br>UP-PGH</p>
    <p>Dear Dr. Lat-Luna:</p>
    <p>We are respectfully requesting expedited acquisition of FINANCIAL ASSISTANCE for our patient ${data.name}, ${data.ageSex}, with a diagnosis of ${data.diagnosis}. The patient is for adjuvant chemotherapy with ${data.includeProcarbazine ? "procarbazine and lomustine" : "lomustine"}.</p>
    <p>In line with this, we are kindly requesting your kind office if you can extend any form of assistance to our patient.</p>
    <p>Thank you for your kind consideration.</p>
    <p>Yours truly,</p>
    <table class="signature-table">
      <tbody>
        <tr>
          <td>
        <div class="signature-name">Elizer M. Montemayor, MD, FPNA</div>
        <div>Neuro-Oncology Fellow</div>
        <div>Division of Adult Neurology</div>
        <div>Department of Neurosciences, UP-PGH</div>
          </td>
          <td>
        <div class="signature-name">Julette Marie F. Batara, MD, FPNA</div>
        <div>Neuro-Oncology Consultant</div>
        <div>Division of Adult Neurology</div>
        <div>Department of Neurosciences, UP-PGH</div>
          </td>
        </tr>
      </tbody>
    </table>
  `;
}

const documents = {
  protocol,
  endorsement,
  dswd: (data) => assistanceLetter(data, "To Department of Social Welfare and Development:"),
  pcso: (data) => assistanceLetter(data, "To Philippine Charity Sweepstakes Office"),
  lstb,
  jl: justification,
};

const documentNames = {
  protocol: "PCV Protocol",
  endorsement: "PCV Chemo Endorsement",
  dswd: "DSWD Letter",
  pcso: "PCSO Letter",
  lstb: "LSTB Letter",
  jl: "Justification Letter",
};

function downloadBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

const W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";

const templatePaths = {
  protocol: "templates/PCV_protocol.docx",
  endorsement: "templates/PCV_Chemo_endorsement.docx",
  letters: "templates/DSWD_PCSO_LSTB_JL_Letters.docx",
};

async function templateBytes(key) {
  try {
    const response = await fetch(templatePaths[key]);
    if (response.ok) {
      return new Uint8Array(await response.arrayBuffer());
    }
  } catch (_) {
    // file:// pages may block local fetches, so the embedded copy below is the fallback.
  }

  const base64 = window.PCV_TEMPLATE_DOCX?.[key];
  if (!base64) throw new Error(`Missing DOCX template: ${key}`);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

function wordEls(root, tagName) {
  return Array.from(root.getElementsByTagNameNS(W_NS, tagName));
}

function childWordEls(root, tagName) {
  return Array.from(root.childNodes).filter(
    (node) => node.nodeType === Node.ELEMENT_NODE && node.namespaceURI === W_NS && node.localName === tagName,
  );
}

function table(doc, index) {
  return wordEls(doc, "tbl")[index];
}

function row(tbl, index) {
  return childWordEls(tbl, "tr")[index];
}

function cell(tbl, rowIndex, cellIndex) {
  return childWordEls(row(tbl, rowIndex), "tc")[cellIndex];
}

function removeRow(tbl, rowIndex) {
  const target = row(tbl, rowIndex);
  if (target) tbl.removeChild(target);
}

function makeWordEl(doc, tagName) {
  return doc.createElementNS(W_NS, `w:${tagName}`);
}

function setElementText(el, text) {
  const doc = el.ownerDocument;
  const textNodes = wordEls(el, "t");
  if (textNodes.length) {
    textNodes[0].textContent = text;
    textNodes[0].setAttributeNS("http://www.w3.org/XML/1998/namespace", "xml:space", "preserve");
    textNodes.slice(1).forEach((node) => {
      node.textContent = "";
    });
    return;
  }

  let paragraph = wordEls(el, "p")[0];
  if (!paragraph) {
    paragraph = makeWordEl(doc, "p");
    el.appendChild(paragraph);
  }
  const run = makeWordEl(doc, "r");
  const textNode = makeWordEl(doc, "t");
  textNode.setAttributeNS("http://www.w3.org/XML/1998/namespace", "xml:space", "preserve");
  textNode.textContent = text;
  run.appendChild(textNode);
  paragraph.appendChild(run);
}

function setCellLines(tc, lines) {
  const doc = tc.ownerDocument;
  childWordEls(tc, "p").forEach((paragraph) => tc.removeChild(paragraph));
  lines.forEach((line) => {
    const paragraph = makeWordEl(doc, "p");
    const run = makeWordEl(doc, "r");
    const textNode = makeWordEl(doc, "t");
    textNode.setAttributeNS("http://www.w3.org/XML/1998/namespace", "xml:space", "preserve");
    textNode.textContent = line;
    run.appendChild(textNode);
    paragraph.appendChild(run);
    tc.appendChild(paragraph);
  });
}

function paragraphText(paragraph) {
  return wordEls(paragraph, "t")
    .map((node) => node.textContent)
    .join("");
}

function setParagraphText(paragraph, text) {
  setElementText(paragraph, text);
}

function replaceParagraphs(doc, predicate, textFactory) {
  wordEls(doc, "p").forEach((paragraph, index) => {
    const current = paragraphText(paragraph);
    if (predicate(current, index)) {
      setParagraphText(paragraph, typeof textFactory === "function" ? textFactory(current, index) : textFactory);
    }
  });
}

function clearTableDataRows(tbl) {
  const rows = childWordEls(tbl, "tr");
  rows.slice(1).forEach((tr) => tbl.removeChild(tr));
}

function setScheduleTable(tbl, data) {
  const originalRows = childWordEls(tbl, "tr");
  const lomustineTemplate = originalRows[1].cloneNode(true);
  const procarbazineTemplate = originalRows[2]?.cloneNode(true) || originalRows[1].cloneNode(true);
  clearTableDataRows(tbl);

  data.cycles.forEach((cycle) => {
    const nextLomustine = lomustineTemplate.cloneNode(true);
    tbl.appendChild(nextLomustine);
    const lomustineRow = childWordEls(tbl, "tr").length - 1;
    setElementText(cell(tbl, lomustineRow, 0), `${cycle.cycle}${cycle.adjusted ? " *" : ""}`);
    setElementText(cell(tbl, lomustineRow, 1), "Lomustine");
    setElementText(cell(tbl, lomustineRow, 2), "Day 1");
    setElementText(cell(tbl, lomustineRow, 3), formatDate(cycle.lomustine, true));

    if (data.includeProcarbazine) {
      const nextProcarbazine = procarbazineTemplate.cloneNode(true);
      tbl.appendChild(nextProcarbazine);
      const procarbazineRow = childWordEls(tbl, "tr").length - 1;
      setElementText(cell(tbl, procarbazineRow, 0), "");
      setElementText(cell(tbl, procarbazineRow, 1), "Procarbazine");
      setElementText(cell(tbl, procarbazineRow, 2), "Day 8-21");
      setElementText(
        cell(tbl, procarbazineRow, 3),
        `${formatDate(cycle.procarbazineStart, true)} - ${formatDate(cycle.procarbazineEnd, true)}`,
      );
    }
  });
}

async function patchDocx(templateKey, patcher) {
  const docx = await JSZip.loadAsync(await templateBytes(templateKey));
  const xmlPath = "word/document.xml";
  const xml = await docx.file(xmlPath).async("string");
  const parser = new DOMParser();
  const doc = parser.parseFromString(xml, "application/xml");
  patcher(doc);
  docx.file(xmlPath, new XMLSerializer().serializeToString(doc));
  return docx.generateAsync({ type: "blob" });
}

function patchProtocolDoc(doc, data) {
  const patientTable = table(doc, 0);
  setElementText(cell(patientTable, 0, 0), `NAME: ${data.name}`);
  setElementText(cell(patientTable, 0, 1), `DATE: ${formatDate(data.formDate)}`);
  setElementText(cell(patientTable, 1, 0), `ADDRESS: ${data.address}`);
  setElementText(cell(patientTable, 1, 1), `AGE/SEX: ${data.ageSex}`);
  setElementText(cell(patientTable, 2, 0), `PWI: ${data.diagnosis}`);
  setCellLines(cell(patientTable, 2, 1), [
    `Weight: ${data.weightKg.toFixed(1)} kg`,
    `Height: ${data.heightCm.toFixed(1)} cm`,
    `BSA: ${data.bsaRounded.toFixed(2)} m2`,
  ]);

  setScheduleTable(table(doc, 1), data);
  if (data.hasDoseAdjustment) {
    replaceParagraphs(doc, (text) => text === "ADJUVANT CHEMOTHERAPY REGIMEN", `ADJUVANT CHEMOTHERAPY REGIMEN - ${data.adjustmentCycleLabel}`);
  }

  const drugs = table(doc, 2);
  setElementText(cell(drugs, 1, 1), `${data.lomustineMgM2} mg/m2`);
  setElementText(cell(drugs, 1, 2), `${data.lomustineDose} mg`);
  setElementText(cell(drugs, 1, 5), String(data.lomustineCaps));
  setElementText(cell(drugs, 1, 6), `Php ${data.pricing.lomustinePrice.toLocaleString("en-US")} for ${data.pricing.lomustinePack} caps`);
  setElementText(cell(drugs, 1, 7), peso.format(data.lomustineTotal).replace("₱", "Php "));
  setElementText(cell(drugs, 3, 1), peso.format(data.total).replace("₱", "Php "));
  if (data.includeProcarbazine) {
    setElementText(cell(drugs, 2, 2), `${data.procarbazineDose} mg`);
    setElementText(cell(drugs, 2, 5), String(data.procarbazineCaps));
    setElementText(
      cell(drugs, 2, 6),
      `Php ${data.pricing.procarbazinePrice.toLocaleString("en-US")} for ${data.pricing.procarbazinePack} caps`,
    );
    setElementText(cell(drugs, 2, 7), peso.format(data.procarbazineTotal).replace("₱", "Php "));
  } else {
    removeRow(drugs, 2);
  }
}

function patchEndorsementDoc(doc, data) {
  const demographics = table(doc, 0);
  setElementText(cell(demographics, 0, 1), data.name);
  setElementText(cell(demographics, 0, 3), data.caseNumber);
  setElementText(cell(demographics, 1, 3), data.ageSex);
  setElementText(cell(demographics, 2, 3), formatDate(data.formDate));
  setElementText(cell(demographics, 3, 3), data.contactNumber);

  replaceParagraphs(doc, (text) => text.startsWith("Height:"), `Height: ${data.heightCm.toFixed(1)} cm; Weight: ${data.weightKg.toFixed(1)} kg; BSA: ${data.bsaRounded.toFixed(2)} m2`);
  replaceParagraphs(doc, (text) => text === "Diagnosis", `Diagnosis: ${data.diagnosis}`);
  replaceParagraphs(doc, (text) => text.startsWith("For radiotherapy"), `For ${data.regimenPlan}`);

  setScheduleTable(table(doc, 3), data);
  if (data.hasDoseAdjustment) {
    replaceParagraphs(doc, (text) => text === "*6-week cycles", `*6-week cycles; ${data.adjustmentCycleLabel}; subsequent cycle dates adjusted`);
  }

  const chemoDrugs = table(doc, 4);
  setElementText(cell(chemoDrugs, 1, 1), `${data.lomustineMgM2} mg/m2`);
  setElementText(cell(chemoDrugs, 1, 3), `${data.lomustineDose} mg`);
  if (data.includeProcarbazine) {
    setElementText(cell(chemoDrugs, 2, 3), `${data.procarbazineDose} mg`);
  } else {
    removeRow(chemoDrugs, 2);
  }

  const chemoProtocol = table(doc, 6);
  if (!data.includeProcarbazine) {
    setCellLines(cell(chemoProtocol, 0, 1), [
      "Do baseline CBC (check ANC), liver function tests",
      "Premedications:",
      "30 min prior to Lomustine",
      "Ondansetron 8 mg/tab, 1 tab",
      "Dexamethasone 4 mg/tab, 3 tabs",
    ]);
  }
  setCellLines(cell(chemoProtocol, 1, 1), [
    `On Day 1, give Lomustine ${data.lomustineDose} mg (40 mg/cap x ${data.lomustineCapsPerDose} caps) with 1 glass of water. Fast 4 hours before and 2 hours after intake.`,
    ...(data.includeProcarbazine
      ? [
          `On Days 8-21, give Procarbazine ${data.procarbazineDose} mg (50 mg/cap x ${data.procarbazineCapsPerDay} cap${data.procarbazineCapsPerDay > 1 ? "s" : ""}) once a day.`,
        ]
      : []),
  ]);
}

function patchLettersDoc(doc, data) {
  const endorsementLine = `Respectfully endorsing my patient ${data.name}, ${data.ageSex}, currently being managed as a case of ${data.diagnosis}. They will undergo ${data.regimenPlan}.`;

  replaceParagraphs(doc, (text) => text === "[Date today]", formatDate(data.formDate));
  replaceParagraphs(doc, (text) => text.includes("NAME, AGE/SEX") && text.includes("[Diagnosis]"), endorsementLine);
  replaceParagraphs(
    doc,
    (text) => text.includes("We are requesting your kind office to assist them"),
    "We are requesting your kind office to assist them in the acquisition of the following medication for two cycles of chemotherapy:",
  );
  replaceParagraphs(
    doc,
    (text) => text.startsWith("Lomustine") && text.includes("40 mg/cap"),
    `Lomustine 40 mg/cap - #${data.lomustineCapsForTwoCycles} good for 2 cycles`,
  );
}

async function downloadZip(data) {
  if (!window.JSZip || !window.PCV_TEMPLATE_DOCX) {
    window.alert("Template export support did not load. Please refresh the app and try again.");
    return;
  }

  try {
    const zip = new JSZip();
    const [protocolBlob, endorsementBlob, lettersBlob] = await Promise.all([
      patchDocx("protocol", (doc) => patchProtocolDoc(doc, data)),
      patchDocx("endorsement", (doc) => patchEndorsementDoc(doc, data)),
      patchDocx("letters", (doc) => patchLettersDoc(doc, data)),
    ]);

    zip.file(`${cleanFileName(data.name)}-PCV_protocol.docx`, protocolBlob);
    zip.file(`${cleanFileName(data.name)}-PCV_Chemo_endorsement.docx`, endorsementBlob);
    zip.file(`${cleanFileName(data.name)}-DSWD_PCSO_LSTB_JL_Letters.docx`, lettersBlob);

    const blob = await zip.generateAsync({ type: "blob" });
    downloadBlob(blob, `${cleanFileName(data.name)}-pcv-template-documents.zip`);
  } catch (error) {
    console.error(error);
    window.alert("Could not generate the template-based Word files. Please refresh the app and try again.");
  }
}

document.querySelectorAll("[data-unit-target]").forEach((button) => {
  button.addEventListener("click", () => {
    const target = button.dataset.unitTarget;
    state[target] = button.dataset.unit;
    button.parentElement.querySelectorAll("button").forEach((peer) => peer.classList.toggle("active", peer === button));
    els.weightLabel.textContent = state.weightUnit === "kg" ? "Weight in kg" : "Weight in lb";
    els.heightCmFields.classList.toggle("hidden", state.heightUnit !== "cm");
    els.heightFtFields.classList.toggle("hidden", state.heightUnit !== "ftin");
    els.heightFtFields.style.display = state.heightUnit === "ftin" ? "grid" : "";
    updateSummary();
  });
});

function syncTreatmentControls() {
  els.customLomustineField.classList.toggle("hidden", els.lomustineDoseMode.value !== "specified");
  els.generalPlan.value = regimenPlan(els.includeProcarbazine.checked);
  els.adjustmentDate.disabled = els.adjustmentCycle.value === "none";
}

els.includeProcarbazine.addEventListener("change", () => {
  els.lomustineDoseMode.value = els.includeProcarbazine.checked ? "110" : "130";
  syncTreatmentControls();
  updateSummary();
});
els.lomustineDoseMode.addEventListener("change", () => {
  syncTreatmentControls();
  updateSummary();
});
els.adjustmentCycle.addEventListener("change", () => {
  if (els.adjustmentCycle.value === "none") {
    els.adjustmentDate.value = "";
  }
  syncTreatmentControls();
  updateSummary();
});
els.adjustmentDate.addEventListener("change", updateSummary);

els.form.addEventListener("input", updateSummary);
els.previewSelect.addEventListener("change", updateSummary);
els.downloadAll.addEventListener("click", () => {
  const data = compute();
  downloadZip(data);
});
els.printPreview.addEventListener("click", () => window.print());
els.loadSample.addEventListener("click", () => {
  els.name.value = "Umendal, Bernardo Ramos";
  els.caseNumber.value = "5422848";
  els.contactNumber.value = "09159622101";
  els.address.value = "B2 L41 Veraville Royale Talon Dos Las Pinas";
  els.diagnosis.value = "Oligodendroglioma, IDH-mutant and 1p/19q-codeleted, CNS WHO grade 3";
  els.age.value = "46";
  els.sex.value = "Male";
  els.weight.value = "81";
  els.heightCm.value = "169";
  els.cycleStart.value = "2025-08-17";
  els.adjustmentCycle.value = "none";
  els.adjustmentDate.value = "";
  els.includeProcarbazine.checked = true;
  els.lomustineDoseMode.value = "110";
  syncTreatmentControls();
  updateSummary();
});

els.formDate.value = isoDate(new Date());
els.cycleStart.value = isoDate(new Date());
syncTreatmentControls();
updateSummary();
