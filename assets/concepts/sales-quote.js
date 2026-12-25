// Local walkthrough only. No emails or orders leave the example.
const quote = document.querySelector('.quote-demo');
const advanceQuote = quote.querySelector('button');
const stagesOfSale = [
  ['Enquiry · EN-1042', 'Price needed', 'Look up the selling price for 24 flanges.', 'Update price'],
  ['Enquiry · EN-1042', 'Price updated', 'The BOM price for this batch is £48 per flange.', 'Create quote'],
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
  quote.querySelector('[data-price]').textContent = quoteStep ? '£48.00' : '—';
  if (quoteStep === 1) {
    const source = document.createElement('small');
    source.textContent = 'BOM Price';
    quote.querySelector('[data-price]').append(source);
  }
  quote.querySelector('[data-total]').textContent = quoteStep ? '£1,152.00' : '—';
  quote.querySelector('[data-state]').textContent = status;
  quote.querySelector('[data-note]').textContent = note;
  quote.querySelector('.quote-action a').hidden = quoteStep !== stagesOfSale.length - 1;
  advanceQuote.textContent = action;
});
