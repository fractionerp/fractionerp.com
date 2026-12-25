// Local walkthrough only. No emails or orders leave the example.
const quote = document.querySelector('.quote-demo');
const advanceQuote = quote.querySelector('button');
// Default flange BOM: £21.50 per part, £60 setup per batch, 50% gross margin.
const gbp = new Intl.NumberFormat('en-GB', {style: 'currency', currency: 'GBP'});
const breaksTable = quote.querySelector('.quote-breaks');
const requested = Number(quote.querySelector('[data-units]').textContent);
const priceBreaks = [[2, 3], [5, 5], [10, 7], [24, 10]].map(([units, days]) => ({
  units, days, price: (21.5 + 60 / units) / 0.5
}));
const selected = priceBreaks.find(tier => tier.units === requested);
for (const tier of priceBreaks) {
  if (tier === selected) continue;
  const row = breaksTable.tBodies[0].insertRow();
  for (const value of [tier.units, gbp.format(tier.price), tier.days + ' days']) {
    row.insertCell().textContent = value;
  }
}
const options = quote.querySelector('.quote-options');
const outbox = quote.querySelector('.quote-outbox');
const total = gbp.format(selected.price * selected.units);
quote.querySelector('[data-pdf-total]').textContent = total;
const enquiry = 'Enquiry · EN-1042';
const quotation = 'Quotation · Q-1042';
const stagesOfSale = [
  ['empty', enquiry, 'Price needed', 'Check prices and lead times for this part.', 'Refresh price'],
  ['bom', enquiry, 'BOM price found', 'Check the price and lead time for 24 flanges.', 'Complete quote'],
  ['quote', quotation, 'PDF ready', 'The quotation is attached and ready to send.', 'Email quote'],
  ['sent', quotation, 'Quote emailed', 'The customer has replied to Q-1042.', 'Read reply'],
  ['accepted', quotation, 'Customer accepted', '“Please go ahead with all 24. Our order number is PO-318.”', 'Create sales order'],
  ['order', 'Sales order · SO-1042', 'Order confirmed · PO-318', 'You need 24 steel blanks. There are 18 in stock.', 'Reset demo']
];
let quoteStep = 0;
advanceQuote.addEventListener('click', async () => {
  if (!outbox.hidden) {
    if (advanceQuote.getAttribute('aria-disabled') === 'true') return;
    advanceQuote.setAttribute('aria-disabled', 'true');
    advanceQuote.textContent = 'Sending…';
    quote.querySelector('[data-state]').textContent = 'Sending Q-1042.pdf';
    quote.querySelector('[data-note]').textContent = '';
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const swipe = outbox.querySelector('.quote-paper').animate([
        {transform: 'translateX(0)', opacity: 1},
        {transform: 'translateX(-1%)', opacity: 1, offset: 0.18},
        {transform: 'translateX(106%)', opacity: 0.2}
      ], {duration: 2000, easing: 'ease-in-out', fill: 'forwards'});
      try { await swipe.finished; } catch { /* Continue if the browser cancels the animation. */ }
      swipe.cancel();
    }
    advanceQuote.removeAttribute('aria-disabled');
  }
  quoteStep = (quoteStep + 1) % stagesOfSale.length;
  const [step, documentName, status, note, action] = stagesOfSale[quoteStep];
  quote.dataset.step = step;
  quote.querySelector('[data-document]').textContent = documentName;
  options.open = false;
  options.hidden = step !== 'bom';
  outbox.hidden = step !== 'quote';
  const priceCell = quote.querySelector('[data-price]');
  priceCell.textContent = step === 'empty' ? '—' : gbp.format(selected.price);
  if (step === 'bom') {
    const source = document.createElement('small');
    source.textContent = '(BOM Price)';
    priceCell.append(source);
  }
  quote.querySelector('[data-lead]').textContent = step === 'empty' ? '—' : selected.days + ' working days';
  quote.querySelector('[data-total]').textContent = step === 'empty' ? '—' : total;
  quote.querySelector('[data-state]').textContent = status;
  quote.querySelector('[data-note]').textContent = note;
  quote.querySelector('.quote-action a').hidden = step !== 'order';
  advanceQuote.textContent = action;
});
