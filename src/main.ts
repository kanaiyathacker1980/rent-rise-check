import { readAnswers } from './answers.ts';
import { reminder } from './reminder.ts';
import { resultPage, stopPage } from './result.ts';
import { checkNotice } from './rules.ts';

const form = document.querySelector<HTMLFormElement>('#check')!;
const result = document.querySelector<HTMLElement>('#result')!;
const part = (name: string) => form.querySelector<HTMLElement>('[data-after="' + name + '"]')!;
const answers = () => Object.fromEntries([...new FormData(form)].map(([name, value]) => [name, String(value)]));

/** Today by the clock on the wall, not in UTC. */
function today(): string {
  const now = new Date();
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
}

function showQuestions(): void {
  const given = answers();
  part('scope').hidden = given.country !== 'england' || given.landlord !== 'private';
  part('how').hidden = given.how !== 'form4a' && given.how !== 'other';
  form.querySelector<HTMLElement>('[data-field="newRentStarts"]')!.hidden = given.how === 'other';
  part('increase').hidden = given.increase !== 'formal' && given.increase !== 'review-clause';
  part('formal').hidden = given.increase !== 'formal';
  part('first').hidden = given.onlyIncrease !== 'no';
}

function showErrors(errors: Record<string, string>): void {
  for (const field of form.querySelectorAll<HTMLElement>('[data-field]')) {
    const message = errors[field.dataset.field!];
    const place = field.querySelector<HTMLElement>('.error')!;
    place.hidden = !message;
    place.textContent = message ?? '';
    for (const input of field.querySelectorAll('input')) {
      input.toggleAttribute('aria-invalid', Boolean(message));
      if (message) { input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', place.id); }
      else input.removeAttribute('aria-describedby');
    }
  }
}

function show(html: string, kind: string): void {
  result.innerHTML = html;
  result.className = 'letter ' + kind;
  result.hidden = false;
}

form.addEventListener('change', () => {
  showQuestions();
  result.hidden = true; // An old answer must not sit under new details.
  const read = readAnswers(answers(), today());
  if (read.kind === 'stop') show(stopPage(read.why), 'stopped');
});
form.addEventListener('input', () => { if (!result.classList.contains('stopped')) result.hidden = true; });

form.addEventListener('submit', event => {
  event.preventDefault();
  const read = readAnswers(answers(), today());
  if (read.kind === 'stop') return;
  showErrors(read.kind === 'errors' ? read.errors : {});
  if (read.kind === 'errors') {
    result.hidden = true;
    form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    return;
  }
  const checked = checkNotice(read.notice, today());
  const goodNews = read.notice.how === 'other' && checked.verdict === 'problem';
  show(resultPage(read.notice, checked, read.rentNow, read.rentNew), goodNews ? 'clear' : { problem: 'problem', 'get-advice': 'advice', 'no-problem-found': 'clear' }[checked.verdict]);
  result.focus({ preventScroll: true });
  result.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });

  result.querySelector('#remind')?.addEventListener('click', () => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([reminder(checked.tribunal!.lastDay, new Date())], { type: 'text/calendar' }));
    link.download = 'rent-challenge-last-day.ics';
    link.click();
    URL.revokeObjectURL(link.href);
  });
  result.querySelector('#copy')?.addEventListener('click', async () => {
    const said = result.querySelector<HTMLElement>('#copied')!;
    const letter = result.querySelector<HTMLTextAreaElement>('#letter')!;
    try {
      await navigator.clipboard.writeText(letter.value);
      said.textContent = 'Letter copied.';
    } catch {
      letter.select();
      said.textContent = 'Your browser blocked copying. The letter is selected, so you can copy it yourself.';
    }
  });
});

showQuestions();
