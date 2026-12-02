const barcodeInput = document.querySelector("#barcode-input");
const scanStatus = document.querySelector("#scan-status");
const scanList = document.querySelector("#scan-list");
const emptyState = document.querySelector("#empty-state");
const downloadCsv = document.querySelector("#download-csv");

const scansById = new Map();
let requestCount = 0;

function focusBarcodeInput() {
  barcodeInput.focus({ preventScroll: true });
}

function renderScans() {
  const scans = Array.from(scansById.values()).sort((left, right) => right.id - left.id);
  scanList.replaceChildren();

  for (const scan of scans.slice(0, 100)) {
    const item = document.createElement("li");
    const serial = document.createElement("span");
    const date = document.createElement("time");

    item.className = "scan-item";
    serial.className = "scan-serial";
    serial.textContent = scan.serial_no;
    date.className = "scan-date";
    date.textContent = scan.scanned_at;

    item.append(serial, date);
    scanList.append(item);
  }

  emptyState.hidden = scans.length > 0;
}

async function loadScans() {
  const response = await fetch("/api/scans");
  if (!response.ok) {
    throw new Error("Daftar scan gagal dimuat.");
  }

  const scans = await response.json();
  for (const scan of scans) {
    scansById.set(scan.id, scan);
  }
  renderScans();
}

async function saveScan(serialNo) {
  requestCount += 1;
  scanStatus.textContent = "Menyimpan barcode...";
  scanStatus.classList.remove("is-error");

  try {
    const response = await fetch("/api/scans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ serialNo }),
    });
    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Barcode gagal disimpan.");
    }

    scansById.set(result.id, result);
    renderScans();
    scanStatus.textContent = "Barcode berhasil disimpan";
  } catch (error) {
    scanStatus.textContent = error.message || "Barcode gagal disimpan.";
    scanStatus.classList.add("is-error");
  } finally {
    requestCount -= 1;
    if (requestCount > 0) {
      scanStatus.textContent = "Menyimpan barcode...";
    }
    focusBarcodeInput();
  }
}

barcodeInput.addEventListener("keydown", (event) => {
  if (event.key !== "Enter") {
    return;
  }

  event.preventDefault();
  const serialNo = barcodeInput.value.trim();
  if (!serialNo) {
    focusBarcodeInput();
    return;
  }

  barcodeInput.value = "";
  void saveScan(serialNo);
});

barcodeInput.addEventListener("blur", (event) => {
  if (event.relatedTarget !== downloadCsv) {
    window.setTimeout(focusBarcodeInput, 0);
  }
});

downloadCsv.addEventListener("click", () => {
  window.setTimeout(focusBarcodeInput, 0);
});

window.addEventListener("load", focusBarcodeInput);

loadScans().catch((error) => {
  scanStatus.textContent = error.message || "Daftar scan gagal dimuat.";
  scanStatus.classList.add("is-error");
});
