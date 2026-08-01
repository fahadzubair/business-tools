const STORAGE_KEY = 'biztools-invoice-draft-v2';
const COLORS_KEY = 'biztools-invoice-colors-v1';
const LOGO_SIZE_KEY = 'biztools-invoice-logo-size-v1';
const CURRENCY_KEY = 'biztools-invoice-currency-v1';

const DEFAULT_COLORS = {
  '--color-primary': '#1a2b4a',
  '--color-accent': '#2e7d32',
  '--color-page': '#f0f2f5',
  '--color-surface': '#ffffff',
};

const DEFAULT_CURRENCY = 'USD';
const DEFAULT_LOGO_SIZE = { width: 120, height: 120 };
const LOGO_WIDTH_MIN = 60;
const LOGO_WIDTH_MAX = 320;
const LOGO_HEIGHT_MIN = 40;
const LOGO_HEIGHT_MAX = 240;

const TERMS_DAYS = {
  due_on_receipt: 0,
  net_15: 15,
  net_30: 30,
  net_60: 60,
  net_90: 90,
};

/** Fallback ISO currencies when Intl.supportedValuesOf is unavailable */
const FALLBACK_CURRENCIES = [
  'USD','EUR','GBP','JPY','AUD','CAD','CHF','CNY','HKD','NZD','SEK','KRW','SGD','NOK','MXN','INR','RUB','ZAR','TRY','BRL',
  'TWD','DKK','PLN','THB','IDR','HUF','CZK','ILS','CLP','PHP','AED','COP','SAR','MYR','RON','BGN','PKR','EGP','NGN','BDT',
  'VND','UAH','ARS','QAR','KWD','BHD','OMR','JOD','LKR','NPR','KES','GHS','MAD','TND','DZD','IQD','IRR','AFN','ALL','AMD',
  'AOA','AWG','AZN','BAM','BBD','BIF','BMD','BND','BOB','BSD','BTN','BWP','BYN','BZD','CDF','CRC','CUC','CUP','CVE','DJF',
  'DOP','ERN','ETB','FJD','FKP','GEL','GIP','GMD','GNF','GTQ','GYD','HNL','HRK','HTG','ISK','JMD','KGS','KHR','KMF','KPW',
  'KYD','KZT','LAK','LBP','LRD','LSL','LYD','MDL','MGA','MKD','MMK','MNT','MOP','MRU','MUR','MVR','MWK','MZN','NAD','NIO',
  'PAB','PEN','PGK','PYG','RSD','RWF','SBD','SCR','SDG','SHP','SLE','SLL','SOS','SRD','SSP','STN','SVC','SYP','SZL','TJS',
  'TMT','TOP','TTD','TZS','UGX','UYU','UZS','VES','VUV','WST','XAF','XCD','XOF','XPF','YER','ZMW','ZWL',
];

let activeCurrency = DEFAULT_CURRENCY;

function getCurrencyCodes() {
  try {
    if (typeof Intl !== 'undefined' && typeof Intl.supportedValuesOf === 'function') {
      return Intl.supportedValuesOf('currency');
    }
  } catch {
    /* ignore */
  }
  return FALLBACK_CURRENCIES;
}

function currencySymbol(code = activeCurrency) {
  try {
    const parts = new Intl.NumberFormat('en', {
      style: 'currency',
      currency: code,
      currencyDisplay: 'narrowSymbol',
    }).formatToParts(0);
    return parts.find((part) => part.type === 'currency')?.value || code;
  } catch {
    return code;
  }
}

function money(n, code = activeCurrency) {
  try {
    return (Number.isFinite(n) ? n : 0).toLocaleString('en-US', {
      style: 'currency',
      currency: code,
    });
  } catch {
    return `${currencySymbol(code)}${(Number.isFinite(n) ? n : 0).toFixed(2)}`;
  }
}

const num = (value) => {
  const n = parseFloat(String(value ?? '').replace(/,/g, ''));
  return Number.isFinite(n) ? n : 0;
};

const todayISO = () => toISODate(new Date());

function toISODate(date) {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function addDaysISO(isoDate, days) {
  if (!isoDate) return '';
  const d = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(d.getTime())) return '';
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

function createLineRow(item = { date: '', service: '', description: '', quantity: 1, rate: 0 }) {
  const tr = document.createElement('tr');
  tr.className = 'line-row';
  tr.innerHTML = `
    <td>
      <input class="field-input line-date" type="date" value="${escapeAttr(item.date || '')}" aria-label="Line date" />
    </td>
    <td>
      <input class="field-input line-service" type="text" placeholder="Service" value="${escapeAttr(item.service || item.description || '')}" aria-label="Service" />
    </td>
    <td>
      <input class="field-input line-details" type="text" placeholder="Description" value="${escapeAttr(item.details || '')}" aria-label="Description" />
    </td>
    <td>
      <input class="field-input line-qty" type="number" min="0" step="any" value="${escapeAttr(item.quantity)}" aria-label="Quantity" />
    </td>
    <td>
      <div class="rate-wrap">
        <span class="currency-symbol">${escapeAttr(currencySymbol())}</span>
        <input class="field-input line-rate" type="number" min="0" step="0.01" value="${escapeAttr(item.rate)}" aria-label="Rate" />
      </div>
    </td>
    <td class="amount-cell"><span class="line-amount">${escapeAttr(money(0))}</span></td>
    <td class="no-print">
      <button type="button" class="row-remove" aria-label="Remove line item">×</button>
    </td>
  `;
  return tr;
}

function escapeAttr(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;');
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatDisplayDate(isoDate) {
  if (!isoDate) return '';
  const d = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${mm}/${dd}/${yyyy}`;
}

function formatPlainMoney(n) {
  return (Number.isFinite(n) ? n : 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function isValidLogoDataUrl(value) {
  return typeof value === 'string' && value.startsWith('data:image/');
}

/** Make near-white pixels transparent so PNG logos print without a solid background box */
function stripLogoBackground(dataUrl, threshold = 248) {
  return new Promise((resolve) => {
    if (!isValidLogoDataUrl(dataUrl)) {
      resolve('');
      return;
    }
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || img.width;
        canvas.height = img.naturalHeight || img.height;
        if (!canvas.width || !canvas.height) {
          resolve(dataUrl);
          return;
        }
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const pixels = imageData.data;
        for (let i = 0; i < pixels.length; i += 4) {
          const r = pixels[i];
          const g = pixels[i + 1];
          const b = pixels[i + 2];
          if (r >= threshold && g >= threshold && b >= threshold) {
            pixels[i + 3] = 0;
          }
        }
        ctx.putImageData(imageData, 0, 0);
        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

function initInvoiceApp() {
  const root = document.getElementById('invoice-app');
  if (!root) return;

  const lineBody = document.getElementById('line-items');
  const addLineBtn = document.getElementById('add-line');
  const subtotalEl = document.getElementById('subtotal');
  const taxRateEl = document.getElementById('tax-rate');
  const taxAmountEl = document.getElementById('tax-amount');
  const discountRow = document.getElementById('discount-row');
  const shippingRow = document.getElementById('shipping-row');
  const discountEl = document.getElementById('discount');
  const discountTypeEl = document.getElementById('discount-type');
  const discountAmountEl = document.getElementById('discount-amount');
  const shippingEl = document.getElementById('shipping');
  const totalEl = document.getElementById('total');
  const amountPaidEl = document.getElementById('amount-paid');
  const balanceEl = document.getElementById('balance-due');
  const extrasLinks = document.getElementById('extras-links');
  const addDiscountBtn = document.getElementById('add-discount');
  const addShippingBtn = document.getElementById('add-shipping');
  const removeDiscountBtn = document.getElementById('remove-discount');
  const removeShippingBtn = document.getElementById('remove-shipping');
  const logoFrame = document.getElementById('logo-frame');
  const logoUpload = document.getElementById('logo-upload');
  const logoInput = document.getElementById('logo-input');
  const logoRemove = document.getElementById('logo-remove');
  const logoResizeHandles = document.getElementById('logo-resize-handles');
  const logoResizeHint = document.getElementById('logo-resize-hint');
  const colorPanel = document.getElementById('color-panel');
  const btnColors = document.getElementById('btn-colors');
  const btnColorsReset = document.getElementById('btn-colors-reset');
  const btnPrint = document.getElementById('btn-print');
  const btnReset = document.getElementById('btn-reset');
  const currencySelect = document.getElementById('currency-select');
  const invoiceDate = document.getElementById('invoice-date');
  const dueDate = document.getElementById('due-date');
  const paymentTerms = document.getElementById('payment-terms');
  const paymentTermsCustom = document.getElementById('payment-terms-custom');
  const discountCashOption = document.getElementById('discount-cash-option');

  let saveTimer = null;
  let logoDataUrl = '';
  let logoSizeState = { ...DEFAULT_LOGO_SIZE };
  let logoResizeSession = null;

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function applyLogoSize(size) {
    const width = clamp(Math.round(num(size?.width) || DEFAULT_LOGO_SIZE.width), LOGO_WIDTH_MIN, LOGO_WIDTH_MAX);
    const height = clamp(Math.round(num(size?.height) || DEFAULT_LOGO_SIZE.height), LOGO_HEIGHT_MIN, LOGO_HEIGHT_MAX);
    logoSizeState = { width, height };
    logoFrame.style.setProperty('--logo-width', `${width}px`);
    logoFrame.style.setProperty('--logo-height', `${height}px`);
    document.documentElement.style.setProperty('--print-logo-width', `${width}px`);
    document.documentElement.style.setProperty('--print-logo-height', `${height}px`);
    return logoSizeState;
  }

  function updateLogoSizeControlsVisibility() {
    const hasLogo = Boolean(logoDataUrl) || logoUpload.classList.contains('has-logo');
    showRow(logoResizeHandles, hasLogo);
    showRow(logoResizeHint, hasLogo);
  }

  function currentLogoSize() {
    return { ...logoSizeState };
  }

  function saveLogoSize() {
    const size = applyLogoSize(currentLogoSize());
    try {
      localStorage.setItem(LOGO_SIZE_KEY, JSON.stringify(size));
    } catch {
      /* ignore */
    }
    scheduleSave();
  }

  function loadLogoSize() {
    try {
      const raw = localStorage.getItem(LOGO_SIZE_KEY);
      if (!raw) return { ...DEFAULT_LOGO_SIZE };
      return { ...DEFAULT_LOGO_SIZE, ...JSON.parse(raw) };
    } catch {
      return { ...DEFAULT_LOGO_SIZE };
    }
  }

  function endLogoResize() {
    if (!logoResizeSession) return;
    logoFrame.classList.remove('is-resizing');
    logoResizeSession = null;
    saveLogoSize();
  }

  function onLogoResizeMove(event) {
    if (!logoResizeSession) return;
    const { mode, startX, startY, startWidth, startHeight } = logoResizeSession;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    let width = startWidth;
    let height = startHeight;
    if (mode === 'e' || mode === 'se') width = startWidth + dx;
    if (mode === 's' || mode === 'se') height = startHeight + dy;
    applyLogoSize({ width, height });
  }

  function onLogoResizeUp() {
    endLogoResize();
  }

  function startLogoResize(event, mode) {
    event.preventDefault();
    event.stopPropagation();
    logoResizeSession = {
      mode,
      startX: event.clientX,
      startY: event.clientY,
      startWidth: logoSizeState.width,
      startHeight: logoSizeState.height,
    };
    logoFrame.classList.add('is-resizing');
  }

  function lineCount() {
    return lineBody.querySelectorAll('.line-row').length;
  }

  function isRowActive(row) {
    return Boolean(row) && !row.hasAttribute('hidden');
  }

  function showRow(row, show) {
    if (!row) return;
    if (show) row.removeAttribute('hidden');
    else row.setAttribute('hidden', '');
  }

  function getDiscountAmount(subtotal) {
    if (!isRowActive(discountRow)) return 0;
    const value = num(discountEl.value);
    if (discountTypeEl.value === 'percent') {
      return Math.max(0, subtotal * (value / 100));
    }
    return Math.max(0, value);
  }

  function recalculate() {
    let subtotal = 0;
    lineBody.querySelectorAll('.line-row').forEach((row) => {
      const qty = num(row.querySelector('.line-qty')?.value);
      const rate = num(row.querySelector('.line-rate')?.value);
      const amount = qty * rate;
      subtotal += amount;
      const amountEl = row.querySelector('.line-amount');
      if (amountEl) amountEl.textContent = money(amount);
    });

    const taxRate = num(taxRateEl.value);
    const taxAmount = subtotal * (taxRate / 100);
    const discount = getDiscountAmount(subtotal);
    const shipping = isRowActive(shippingRow) ? num(shippingEl.value) : 0;
    const total = Math.max(0, subtotal + taxAmount - discount + shipping);
    const paid = num(amountPaidEl.value);
    const balance = total - paid;

    subtotalEl.textContent = money(subtotal);
    taxAmountEl.textContent = money(taxAmount);
    discountAmountEl.textContent = money(discount);
    totalEl.textContent = money(total);
    balanceEl.textContent = money(balance);

    scheduleSave();
  }

  function updateExtrasVisibility() {
    showRow(addDiscountBtn, !isRowActive(discountRow));
    showRow(addShippingBtn, !isRowActive(shippingRow));
    showRow(extrasLinks, !isRowActive(discountRow) || !isRowActive(shippingRow));
  }

  function updatePaymentTermsUI() {
    const isCustom = paymentTerms.value === 'custom';
    paymentTermsCustom.hidden = !isCustom;
    if (!isCustom) paymentTermsCustom.value = '';
  }

  function syncDueDateFromTerms() {
    const key = paymentTerms.value;
    if (!(key in TERMS_DAYS)) return;
    const base = invoiceDate.value || todayISO();
    dueDate.value = addDaysISO(base, TERMS_DAYS[key]);
    scheduleSave();
  }

  function clearLogo() {
    logoDataUrl = '';
    const existing = logoUpload.querySelector('#logo-preview');
    if (existing) existing.remove();
    logoUpload.classList.remove('has-logo');
    logoInput.value = '';
    updateLogoSizeControlsVisibility();
  }

  function setLogo(dataUrl) {
    if (!isValidLogoDataUrl(dataUrl)) {
      clearLogo();
      return;
    }
    logoDataUrl = dataUrl;
    let img = logoUpload.querySelector('#logo-preview');
    if (!img) {
      img = document.createElement('img');
      img.id = 'logo-preview';
      img.alt = 'Company logo';
      logoUpload.insertBefore(img, logoRemove);
    }
    img.src = dataUrl;
    img.style.background = 'transparent';
    logoUpload.classList.add('has-logo');
    updateLogoSizeControlsVisibility();
  }

  async function setLogoFromUpload(dataUrl) {
    const cleaned = await stripLogoBackground(dataUrl);
    setLogo(cleaned || dataUrl);
    scheduleSave();
  }

  function getActiveLogoDataUrl() {
    if (isValidLogoDataUrl(logoDataUrl)) return logoDataUrl;
    const preview = logoUpload.querySelector('#logo-preview');
    const src = preview?.currentSrc || preview?.src || '';
    return isValidLogoDataUrl(src) ? src : '';
  }

  function addLine(item) {
    const row = createLineRow({
      date: item?.date || invoiceDate.value || todayISO(),
      service: item?.service || item?.description || '',
      details: item?.details || '',
      quantity: item?.quantity ?? 1,
      rate: item?.rate ?? 0,
    });
    lineBody.appendChild(row);
    recalculate();
  }

  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveDraft, 250);
  }

  function collectLines() {
    return [...lineBody.querySelectorAll('.line-row')].map((row) => ({
      date: row.querySelector('.line-date')?.value || invoiceDate.value || '',
      service: row.querySelector('.line-service')?.value ?? '',
      details: row.querySelector('.line-details')?.value ?? '',
      quantity: num(row.querySelector('.line-qty')?.value),
      rate: num(row.querySelector('.line-rate')?.value),
    }));
  }

  function paymentTermsLabel() {
    const value = paymentTerms.value;
    if (value === 'custom') return paymentTermsCustom.value.trim();
    const labels = {
      due_on_receipt: 'Due on Receipt',
      net_15: 'Net 15',
      net_30: 'Net 30',
      net_60: 'Net 60',
      net_90: 'Net 90',
    };
    return labels[value] || '';
  }

  function syncThemeToPrint(printRoot) {
    const colors = {};
    root.querySelectorAll('input[type="color"][data-var]').forEach((input) => {
      colors[input.dataset.var] = input.value;
    });
    const theme = { ...DEFAULT_COLORS, ...colors };
    Object.entries(theme).forEach(([key, value]) => {
      printRoot.style.setProperty(key, value);
      document.documentElement.style.setProperty(key, value);
    });
    printRoot.style.setProperty('--color-text', '#101828');
    printRoot.style.setProperty('--color-muted', '#667085');
    printRoot.style.setProperty('--color-border', '#d0d5dd');
  }

  function syncPrintDocument() {
    const printRoot = document.getElementById('invoice-print');
    if (!printRoot) return;

    syncThemeToPrint(printRoot);

    const printLogo = document.getElementById('print-logo');
    const printFrom = document.getElementById('print-from');
    const fromText = document.getElementById('from').value.trim();
    const billTo = document.getElementById('bill-to').value.trim();
    const shipTo = document.getElementById('ship-to').value.trim();
    const notes = document.getElementById('notes').value.trim();
    const terms = document.getElementById('terms').value.trim();
    const lines = collectLines();
    const activeLogo = getActiveLogoDataUrl();
    const logoSize = currentLogoSize();

    printRoot.style.setProperty('--print-logo-width', `${logoSize.width}px`);
    printRoot.style.setProperty('--print-logo-height', `${logoSize.height}px`);
    document.documentElement.style.setProperty('--print-logo-width', `${logoSize.width}px`);
    document.documentElement.style.setProperty('--print-logo-height', `${logoSize.height}px`);

    if (activeLogo) {
      printLogo.src = activeLogo;
      printLogo.alt = 'Company logo';
      printLogo.removeAttribute('hidden');
      // Image only — no box; blends into invoice background
      printLogo.style.cssText = [
        'width:auto',
        'height:auto',
        `max-width:${logoSize.width}px`,
        `max-height:${logoSize.height}px`,
        'margin:0',
        'padding:0',
        'border:0',
        'outline:none',
        'background:transparent',
        'box-shadow:none',
        'border-radius:0',
      ].join(';');
    } else {
      printLogo.removeAttribute('src');
      printLogo.setAttribute('hidden', '');
      printLogo.removeAttribute('style');
    }

    printFrom.textContent = fromText;
    printFrom.hidden = !fromText;
    document.getElementById('print-bill-to').textContent = billTo || '—';
    document.getElementById('print-number').textContent = document.getElementById('invoice-number').value || '—';
    document.getElementById('print-date').textContent = formatDisplayDate(invoiceDate.value) || '—';

    const shipWrap = document.getElementById('print-ship-wrap');
    shipWrap.hidden = !shipTo;
    document.getElementById('print-ship-to').textContent = shipTo;

    const dueWrap = document.getElementById('print-due-wrap');
    dueWrap.hidden = !dueDate.value;
    document.getElementById('print-due').textContent = formatDisplayDate(dueDate.value);

    const termsPayment = paymentTermsLabel();
    const termsWrap = document.getElementById('print-terms-wrap');
    termsWrap.hidden = !termsPayment;
    document.getElementById('print-terms-payment').textContent = termsPayment;

    const po = document.getElementById('po-number').value.trim();
    const poWrap = document.getElementById('print-po-wrap');
    poWrap.hidden = !po;
    document.getElementById('print-po').textContent = po;

    const printLines = document.getElementById('print-lines');
    printLines.innerHTML = lines
      .map((line) => {
        const amount = line.quantity * line.rate;
        return `<tr>
          <td>${escapeHtml(formatDisplayDate(line.date) || formatDisplayDate(invoiceDate.value))}</td>
          <td>${escapeHtml(line.service)}</td>
          <td>${escapeHtml(line.details)}</td>
          <td class="num">${escapeHtml(String(line.quantity || 0))}</td>
          <td class="num">${escapeHtml(money(line.rate))}</td>
          <td class="num">${escapeHtml(money(amount))}</td>
        </tr>`;
      })
      .join('');

    let subtotal = 0;
    lines.forEach((line) => {
      subtotal += line.quantity * line.rate;
    });
    const taxRate = num(taxRateEl.value);
    const taxAmount = subtotal * (taxRate / 100);
    const discount = getDiscountAmount(subtotal);
    const shipping = isRowActive(shippingRow) ? num(shippingEl.value) : 0;
    const total = Math.max(0, subtotal + taxAmount - discount + shipping);
    const paid = num(amountPaidEl.value);
    const balance = total - paid;

    const totalsRows = document.getElementById('print-totals-rows');
    const rows = [];
    if (taxAmount > 0 || discount > 0 || shipping > 0 || paid > 0) {
      rows.push(`<div class="print-doc__total-row"><span>Subtotal</span><span>${money(subtotal)}</span></div>`);
    }
    if (taxAmount > 0) {
      rows.push(`<div class="print-doc__total-row"><span>Tax (${escapeHtml(String(taxRate))}%)</span><span>${money(taxAmount)}</span></div>`);
    }
    if (discount > 0) {
      rows.push(`<div class="print-doc__total-row"><span>Discount</span><span>-${money(discount)}</span></div>`);
    }
    if (shipping > 0) {
      rows.push(`<div class="print-doc__total-row"><span>Shipping</span><span>${money(shipping)}</span></div>`);
    }
    if (paid > 0) {
      rows.push(`<div class="print-doc__total-row"><span>Amount Paid</span><span>${money(paid)}</span></div>`);
      rows.push(`<div class="print-doc__total-row"><span>Balance Due</span><span>${money(balance)}</span></div>`);
    }
    totalsRows.innerHTML = rows.join('');
    document.getElementById('print-total').textContent = money(total);

    const notesWrap = document.getElementById('print-notes-wrap');
    notesWrap.hidden = !notes;
    document.getElementById('print-notes').textContent = notes;

    const termsBottom = document.getElementById('print-terms-wrap-bottom');
    termsBottom.hidden = !terms;
    document.getElementById('print-terms').textContent = terms;
  }

  function populateCurrencySelect() {
    const codes = getCurrencyCodes().slice().sort((a, b) => a.localeCompare(b));
    currencySelect.innerHTML = codes
      .map((code) => {
        const symbol = currencySymbol(code);
        const label = symbol && symbol !== code ? `${code} (${symbol})` : code;
        return `<option value="${escapeAttr(code)}">${escapeHtml(label)}</option>`;
      })
      .join('');
  }

  function updateCurrencySymbols() {
    const symbol = currencySymbol(activeCurrency);
    root.querySelectorAll('.currency-symbol').forEach((el) => {
      el.textContent = symbol;
    });
    if (discountCashOption) discountCashOption.textContent = symbol;
  }

  function setCurrency(code, { persist = true } = {}) {
    const next = String(code || DEFAULT_CURRENCY).toUpperCase();
    activeCurrency = getCurrencyCodes().includes(next) ? next : DEFAULT_CURRENCY;
    currencySelect.value = activeCurrency;
    updateCurrencySymbols();
    recalculate();
    if (persist) {
      try {
        localStorage.setItem(CURRENCY_KEY, activeCurrency);
      } catch {
        /* ignore */
      }
      scheduleSave();
    }
  }

  function loadCurrency() {
    try {
      const saved = localStorage.getItem(CURRENCY_KEY);
      if (saved) return saved;
    } catch {
      /* ignore */
    }
    return DEFAULT_CURRENCY;
  }

  function collectDraft() {
    const lines = collectLines();

    return {
      invoiceNumber: document.getElementById('invoice-number').value,
      from: document.getElementById('from').value,
      billTo: document.getElementById('bill-to').value,
      shipTo: document.getElementById('ship-to').value,
      date: invoiceDate.value,
      paymentTerms: paymentTerms.value,
      paymentTermsCustom: paymentTermsCustom.value,
      dueDate: dueDate.value,
      poNumber: document.getElementById('po-number').value,
      notes: document.getElementById('notes').value,
      terms: document.getElementById('terms').value,
      taxRate: num(taxRateEl.value),
      discount: num(discountEl.value),
      discountType: discountTypeEl.value,
      shipping: num(shippingEl.value),
      showDiscount: isRowActive(discountRow),
      showShipping: isRowActive(shippingRow),
      amountPaid: num(amountPaidEl.value),
      currency: activeCurrency,
      logoDataUrl: getActiveLogoDataUrl(),
      logoSize: currentLogoSize(),
      lines: lines.length
        ? lines
        : [{ date: invoiceDate.value || todayISO(), service: '', details: '', quantity: 1, rate: 0 }],
    };
  }

  function saveDraft() {
    const draft = collectDraft();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    } catch {
      try {
        // Large logos can exceed storage quota — keep other draft fields
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...draft, logoDataUrl: '' }));
      } catch {
        /* private mode / hard quota */
      }
    }
  }

  function applyDraft(draft) {
    if (!draft) return;
    document.getElementById('invoice-number').value = draft.invoiceNumber ?? '1';
    document.getElementById('from').value = draft.from ?? '';
    document.getElementById('bill-to').value = draft.billTo ?? '';
    document.getElementById('ship-to').value = draft.shipTo ?? '';
    if (draft.currency) setCurrency(draft.currency, { persist: false });
    invoiceDate.value = draft.date ?? todayISO();

    const termsValue = draft.paymentTerms ?? '';
    const knownTerms = ['', 'due_on_receipt', 'net_15', 'net_30', 'net_60', 'net_90', 'custom'];
    if (knownTerms.includes(termsValue)) {
      paymentTerms.value = termsValue;
      paymentTermsCustom.value = draft.paymentTermsCustom ?? '';
    } else if (termsValue) {
      paymentTerms.value = 'custom';
      paymentTermsCustom.value = termsValue;
    } else {
      paymentTerms.value = '';
      paymentTermsCustom.value = '';
    }
    updatePaymentTermsUI();

    dueDate.value = draft.dueDate ?? '';
    document.getElementById('po-number').value = draft.poNumber ?? '';
    document.getElementById('notes').value = draft.notes ?? '';
    document.getElementById('terms').value = draft.terms ?? '';
    taxRateEl.value = draft.taxRate ?? 0;
    discountEl.value = draft.discount ?? 0;
    discountTypeEl.value = draft.discountType === 'cash' ? 'cash' : 'percent';
    shippingEl.value = draft.shipping ?? 0;
    amountPaidEl.value = draft.amountPaid ?? 0;

    showRow(discountRow, Boolean(draft.showDiscount));
    showRow(shippingRow, Boolean(draft.showShipping));
    updateExtrasVisibility();

    if (isValidLogoDataUrl(draft.logoDataUrl)) {
      setLogo(draft.logoDataUrl);
    } else {
      clearLogo();
    }

    if (draft.logoSize) {
      applyLogoSize(draft.logoSize);
      try {
        localStorage.setItem(LOGO_SIZE_KEY, JSON.stringify(currentLogoSize()));
      } catch {
        /* ignore */
      }
    }

    lineBody.innerHTML = '';
    const fallbackLine = {
      date: draft.date || todayISO(),
      service: '',
      details: '',
      quantity: 1,
      rate: 0,
    };
    const lines = (draft.lines?.length ? draft.lines : [fallbackLine]).map((line) => ({
      date: line.date || draft.date || todayISO(),
      service: line.service || line.description || '',
      details: line.details || '',
      quantity: line.quantity ?? 1,
      rate: line.rate ?? 0,
    }));
    lines.forEach(addLine);
  }

  function loadDraft() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  function applyColors(colors) {
    const rootStyle = document.documentElement.style;
    Object.entries(colors).forEach(([key, value]) => {
      rootStyle.setProperty(key, value);
      const input = root.querySelector(`input[data-var="${key}"]`);
      if (input) input.value = value;
    });
  }

  function loadColors() {
    try {
      const raw = localStorage.getItem(COLORS_KEY);
      if (!raw) return { ...DEFAULT_COLORS };
      return { ...DEFAULT_COLORS, ...JSON.parse(raw) };
    } catch {
      return { ...DEFAULT_COLORS };
    }
  }

  function saveColors() {
    const colors = {};
    root.querySelectorAll('input[type="color"][data-var]').forEach((input) => {
      colors[input.dataset.var] = input.value;
    });
    try {
      localStorage.setItem(COLORS_KEY, JSON.stringify(colors));
    } catch {
      /* ignore */
    }
    applyColors(colors);
  }

  function resetForm() {
    localStorage.removeItem(STORAGE_KEY);
    clearLogo();
    showRow(discountRow, false);
    showRow(shippingRow, false);
    discountEl.value = '0';
    discountTypeEl.value = 'percent';
    shippingEl.value = '0';
    updateExtrasVisibility();
    document.getElementById('invoice-number').value = '1';
    document.getElementById('from').value = '';
    document.getElementById('bill-to').value = '';
    document.getElementById('ship-to').value = '';
    invoiceDate.value = todayISO();
    paymentTerms.value = '';
    paymentTermsCustom.value = '';
    updatePaymentTermsUI();
    dueDate.value = '';
    document.getElementById('po-number').value = '';
    document.getElementById('notes').value = '';
    document.getElementById('terms').value = '';
    taxRateEl.value = '0';
    amountPaidEl.value = '0';
    lineBody.innerHTML = '';
    addLine();
    recalculate();
  }

  // Events
  addLineBtn.addEventListener('click', () => addLine());

  lineBody.addEventListener('input', (e) => {
    if (e.target.matches('.line-date, .line-service, .line-details, .line-qty, .line-rate')) recalculate();
  });

  lineBody.addEventListener('click', (e) => {
    const btn = e.target.closest('.row-remove');
    if (!btn) return;
    const row = btn.closest('.line-row');
    if (!row) return;
    if (lineCount() <= 1) {
      row.querySelector('.line-date').value = invoiceDate.value || todayISO();
      row.querySelector('.line-service').value = '';
      row.querySelector('.line-details').value = '';
      row.querySelector('.line-qty').value = '1';
      row.querySelector('.line-rate').value = '0';
    } else {
      row.remove();
    }
    recalculate();
  });

  [taxRateEl, discountEl, shippingEl, amountPaidEl, discountTypeEl].forEach((el) => {
    el.addEventListener('input', recalculate);
    el.addEventListener('change', recalculate);
  });

  root
    .querySelectorAll('#invoice-number, #from, #bill-to, #ship-to, #due-date, #po-number, #notes, #terms, #payment-terms-custom')
    .forEach((el) => {
      el.addEventListener('input', scheduleSave);
    });

  invoiceDate.addEventListener('change', () => {
    if (paymentTerms.value in TERMS_DAYS) syncDueDateFromTerms();
    else scheduleSave();
  });

  paymentTerms.addEventListener('change', () => {
    updatePaymentTermsUI();
    if (paymentTerms.value in TERMS_DAYS) syncDueDateFromTerms();
    else scheduleSave();
  });

  addDiscountBtn.addEventListener('click', () => {
    showRow(discountRow, true);
    updateExtrasVisibility();
    discountEl.focus();
    recalculate();
  });

  addShippingBtn.addEventListener('click', () => {
    showRow(shippingRow, true);
    updateExtrasVisibility();
    shippingEl.focus();
    recalculate();
  });

  removeDiscountBtn.addEventListener('click', () => {
    showRow(discountRow, false);
    discountEl.value = '0';
    discountTypeEl.value = 'percent';
    updateExtrasVisibility();
    recalculate();
  });

  removeShippingBtn.addEventListener('click', () => {
    showRow(shippingRow, false);
    shippingEl.value = '0';
    updateExtrasVisibility();
    recalculate();
  });

  logoInput.addEventListener('change', () => {
    const file = logoInput.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      setLogoFromUpload(String(reader.result));
    };
    reader.readAsDataURL(file);
  });

  logoRemove.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    clearLogo();
    scheduleSave();
  });

  btnColors.addEventListener('click', () => {
    const open = !colorPanel.classList.contains('is-open');
    colorPanel.classList.toggle('is-open', open);
    btnColors.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  root.querySelectorAll('input[type="color"][data-var]').forEach((input) => {
    input.addEventListener('input', saveColors);
  });

  logoResizeHandles.addEventListener('pointerdown', (event) => {
    const handle = event.target.closest('.logo-handle');
    if (!handle) return;
    const mode = handle.dataset.resize;
    if (!mode) return;
    handle.setPointerCapture?.(event.pointerId);
    startLogoResize(event, mode);
  });

  window.addEventListener('pointermove', onLogoResizeMove);
  window.addEventListener('pointerup', onLogoResizeUp);
  window.addEventListener('pointercancel', onLogoResizeUp);

  btnColorsReset.addEventListener('click', () => {
    applyColors(DEFAULT_COLORS);
    try {
      localStorage.setItem(COLORS_KEY, JSON.stringify(DEFAULT_COLORS));
    } catch {
      /* ignore */
    }
  });

  currencySelect.addEventListener('change', () => {
    setCurrency(currencySelect.value);
  });

  function handlePrint() {
    syncPrintDocument();
    // Allow the browser a tick to paint the logo into the print document
    requestAnimationFrame(() => {
      window.print();
    });
  }

  btnPrint.addEventListener('click', handlePrint);
  window.addEventListener('beforeprint', syncPrintDocument);

  btnReset.addEventListener('click', () => {
    if (confirm('Clear this invoice and start over?')) resetForm();
  });

  // Boot
  populateCurrencySelect();
  applyColors(loadColors());
  applyLogoSize(loadLogoSize());
  setCurrency(loadCurrency(), { persist: false });
  clearLogo();
  updateLogoSizeControlsVisibility();
  const draft = loadDraft();
  if (draft) {
    applyDraft(draft);
  } else {
    invoiceDate.value = todayISO();
    updatePaymentTermsUI();
    addLine();
    updateExtrasVisibility();
    recalculate();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initInvoiceApp);
} else {
  initInvoiceApp();
}
