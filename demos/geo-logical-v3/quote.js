const form = document.querySelector('#quote-form');
const service = document.querySelector('#service');
const confirmation = document.querySelector('#confirmation');
const confirmationTitle = document.querySelector('#confirmation-title');
const selectedService = new URLSearchParams(location.search).get('service');

if ([...service.options].some(option => option.value === selectedService)) {
  service.value = selectedService;
}

form.addEventListener('submit', event => {
  event.preventDefault();
  document.querySelector('#confirmed-service').textContent = service.selectedOptions[0].textContent;
  form.reset();
  form.hidden = true;
  confirmation.hidden = false;
  confirmationTitle.focus();
});

document.querySelector('#restart').addEventListener('click', () => {
  confirmation.hidden = true;
  form.hidden = false;
  service.focus();
});

form.hidden = false;
