// Local walkthrough only. No emails or orders leave the example.
const quote = document.querySelector('.quote-demo');
const advanceQuote = quote.querySelector('button');
// Default flange BOM: £21.50 per part, £60 setup per batch, 50% gross margin.
const gbp = new Intl.NumberFormat('en-GB', {style: 'currency', currency: 'GBP'});
const breaksTable = quote.querySelector('.quote-breaks');
const requested = Number(quote.querySelector('[data-units]').textContent);
const priceBreaks = [[2, 3], [5, 5], [10, 7], [24, 10]].map(([units, days]) => {
  const price = (21.5 + 60 / units) / 0.5;
  const row = breaksTable.tBodies[0].insertRow();
  if (units === requested) row.className = 'requested';
  for (const value of [units, gbp.format(price), days + ' days']) {
    row.insertCell().textContent = value;
  }
  return {units, price, days};
});
const selected = priceBreaks.find(tier => tier.units === requested);
const stagesOfSale = [
  ['Enquiry · EN-1042', 'Price needed', 'Check prices and lead times for this part.', 'View price breaks'],
  ['Enquiry · EN-1042', 'BOM price breaks', 'Estimated lead times in working days.', 'Apply 24-unit price'],
  ['Enquiry · EN-1042', 'Price updated', 'The quote includes the price and lead time for 24 flanges.', 'Create quote'],
  ['Quotation · Q-1042', 'Quote ready', 'Q-1042.pdf is ready to send to the customer.', 'Email quote'],
  ['Quotation · Q-1042', 'Quote sent', 'The customer has replied to Q-1042.', 'Read reply'],
  ['Quotation · Q-1042', 'Customer accepted', '“Please go ahead with all 24. Our order number is PO-318.”', 'Create sales order'],
  ['Sales order · SO-1042', 'Order confirmed · PO-318', 'You need 24 steel blanks. There are 18 in stock.', 'Reset demo']
];
let quoteStep = 0;
advanceQuote.addEventListener('click', () => {
  quoteStep = (quoteStep + 1) % stagesOfSale.length;
  const [documentName, status, note, action] = stagesOfSale[quoteStep];
  quote.dataset.step = quoteStep;
  quote.querySelector('[data-document]').textContent = documentName;
  breaksTable.hidden = quoteStep !== 1;
  quote.querySelector('dl').hidden = quoteStep === 1;
  const priced = quoteStep >= 2;
  quote.querySelector('[data-price]').textContent = priced ? gbp.format(selected.price) : '—';
  if (quoteStep === 2) {
    const source = document.createElement('small');
    source.textContent = 'BOM Price';
    quote.querySelector('[data-price]').append(source);
  }
  quote.querySelector('[data-lead]').textContent = priced ? selected.days + ' working days' : '—';
  quote.querySelector('[data-total]').textContent = priced ? gbp.format(selected.price * selected.units) : '—';
  quote.querySelector('[data-state]').textContent = status;
  quote.querySelector('[data-note]').textContent = note;
  quote.querySelector('.quote-action a').hidden = quoteStep !== stagesOfSale.length - 1;
  advanceQuote.textContent = action;
});
