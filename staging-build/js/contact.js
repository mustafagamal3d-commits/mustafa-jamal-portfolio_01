const form = document.getElementById('contactInquiryForm');
const modal = document.getElementById('inquirySuccessModal');
const attachments = document.getElementById('attachments');
const dropZone = document.getElementById('attachmentDropZone');
const attachmentNames = document.getElementById('attachmentNames');

function updateAttachments() {
  const files = [...attachments.files];
  const invalid = files.some(file => !/\.(jpe?g|png|webp|pdf|zip)$/i.test(file.name))
    || files.reduce((total, file) => total + file.size, 0) > 10_000_000;
  const message = document.documentElement.lang === 'ar'
    ? 'اختار ملفات JPG أو PNG أو WEBP أو PDF أو ZIP بإجمالي لا يتجاوز ١٠ ميجابايت.'
    : 'Choose JPG, PNG, WEBP, PDF, or ZIP files totaling up to 10 MB.';
  attachments.setCustomValidity(invalid ? message : '');
  attachmentNames.textContent = files.map(file => file.name).join(', ');
}

attachments.addEventListener('change', updateAttachments);
form.addEventListener('reset', () => queueMicrotask(updateAttachments));
dropZone.addEventListener('dragover', event => event.preventDefault());
dropZone.addEventListener('drop', event => {
  event.preventDefault();
  attachments.files = event.dataTransfer.files;
  updateAttachments();
  attachments.reportValidity();
});

for (const select of form.querySelectorAll('select')) {
  const field = document.createElement('div');
  field.className = 'contact-select';
  select.before(field);
  const label = document.createElement('span');
  label.setAttribute('aria-hidden', 'true');
  field.append(select, label);
  const syncLabel = () => {
    const selected = select.selectedOptions[0]?.textContent.trim() || '';
    const number = selected.match(/^(\d+[.])\s+|\s+(\d+[.])$/);
    if (!number) { label.textContent = selected; return; }
    const prefix = document.createElement('bdi');
    prefix.dir = 'ltr';
    prefix.textContent = number[1] || number[2];
    label.replaceChildren(prefix, ' ' + selected.replace(number[0], '').trim());
  };
  select.addEventListener('change', syncLabel);
  window.addEventListener('languageChanged', syncLabel);
  syncLabel();
}

const returnUrl = new URL(location.href);
if (returnUrl.searchParams.get('sent') === '1') {
  returnUrl.searchParams.delete('sent');
  history.replaceState(history.state, '', returnUrl);
  modal.style.display = 'flex';
  modal.querySelector('button').focus();
}

form.addEventListener('submit', () => {
  const next = new URL('/contact', location.origin);
  next.searchParams.set('lang', document.documentElement.lang || 'en');
  next.searchParams.set('sent', '1');
  form.elements.namedItem('_next').value = next.href;
});

form.addEventListener('formdata', event => {
  event.formData.delete('attachment');
  Array.from(attachments.files).forEach((file, index) => {
    event.formData.append(index ? `attachment_${index + 1}` : 'attachment', file);
  });
});
