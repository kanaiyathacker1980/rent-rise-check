import type { Stop } from './answers.ts';
import { addMonths, type Day } from './dates.ts';
import { writeLetter } from './letter.ts';
import type { Notice, Problem, Result } from './rules.ts';
import { EVERY, money, say, TIMES_A_YEAR } from './words.ts';

const APPLY = 'https://www.gov.uk/guidance/apply-for-an-open-market-rent-determination';
const SHELTER = 'https://england.shelter.org.uk/housing_advice/private_renting/rent_increases';
const link = (url: string, text: string) => '<a href="' + url + '">' + text + '</a>';
const paragraphs = (...lines: string[]) => lines.map(line => '<p>' + line + '</p>').join('');

/** Everything put into the page is written here or is a date or number we have already checked. Nothing typed is shown as HTML. */
export function stopPage(why: Stop): string {
  const [title, ...lines] = {
    'not-england': ['These rules are only for England', 'Rent rules are different where you live. Get advice from ' + link('https://sheltercymru.org.uk/', 'Shelter Cymru') + ', ' + link('https://scotland.shelter.org.uk/', 'Shelter Scotland') + ' or ' + link('https://www.housingrights.org.uk/', 'Housing Rights in Northern Ireland') + '.'],
    lodger: ['Different rules apply to you', 'If you live with your landlord you are usually a lodger, and landlords do not need to use Form 4A.', link('https://england.shelter.org.uk/housing_advice/private_renting', 'See Shelter’s advice on renting') + ' or ask Citizens Advice.'],
    social: ['Different rules apply to you', 'Council and housing association rents have their own rules.', link('https://england.shelter.org.uk/housing_advice/council_housing_association', 'See Shelter’s advice on council and housing association homes') + '.'],
    'other-home': ['Different rules may apply to you', 'We cannot check this kind of home. ' + link('https://england.shelter.org.uk/get_help', 'Ask Shelter') + ' before you agree to pay more.'],
    'unsure-form': ['Find the form first', 'Form 4A is a nine-page official form. “Form 4A” is the first thing on page one, above “Landlord’s notice proposing a new rent”.', 'If you were not given that, choose “Another way”. You can ' + link('https://www.gov.uk/guidance/assured-tenancy-forms#Form4A', 'compare it with the real form on GOV.UK') + '.'],
  }[why] as [string, ...string[]];
  return '<h2 id="verdict">' + title + '</h2>' + paragraphs(...lines);
}

export function resultPage(notice: Notice, result: Result, rentNow: number, rentNew: number): string {
  const letter = writeLetter(notice, result, rentNow, rentNew);
  if (result.unsure.includes('old-rules')) return verdict();
  const arguing = result.verdict === 'no-problem-found' && !result.tribunal?.passed;
  return verdict() + dates() + whatNext() + (arguing ? comparePart() : '') + (letter ? letterPart(letter) : '');

  function verdict(): string {
    if (result.verdict === 'problem' && notice.how === 'other')
      return '<h2 id="verdict">Your rent has not gone up</h2>' + paragraphs('A private landlord can only raise the rent by giving you Form 4A. A text, email, call or ordinary letter does not count, even if your agreement says the rent can rise.', 'If you have already started paying more, ' + link('https://england.shelter.org.uk/get_help', 'talk to Shelter') + ' before you change what you pay.');
    if (result.verdict === 'problem')
      return '<h2 id="verdict">This notice breaks ' + (result.problems.length > 1 ? 'the rules' : 'a rule') + '</h2><ul>' + result.problems.map(p => '<li>' + explain(p) + '</li>').join('') + '</ul>' + paragraphs('A notice that breaks these rules is not valid, so your rent should stay at ' + money(rentNow) + ' ' + EVERY[notice.period] + '. Only a tribunal can decide that for certain.');
    if (result.unsure.includes('old-rules'))
      return '<h2 id="verdict">Get advice on this one</h2>' + paragraphs('You were told before 1 May 2026, when different rules applied. We only check the new ones.', 'Take care before you apply to a tribunal: for these notices it can set a rent higher than your landlord asked for.', link(SHELTER + '/periodic_tenancy', 'See Shelter’s guide, which covers both') + '.');
    if (result.unsure.includes('review-clause'))
      return '<h2 id="verdict">Get advice on this one</h2>' + paragraphs('The form and dates look right, but your rent went up less than a year before because of your agreement. Shelter says that counts towards the one-year wait. The Act itself does not mention it.', link('https://england.shelter.org.uk/get_help', 'Ask Shelter') + ' before the new rent starts.');
    const extra = (rentNew - rentNow) * TIMES_A_YEAR[notice.period];
    return '<h2 id="verdict">We found no problem with the form or dates</h2>' + paragraphs('The new rent would cost you ' + money(Math.round(extra)) + ' more a year. You can still ask for less, or ask a tribunal to decide if it is more than similar homes nearby.');
  }

  function explain({ kind, earliest }: Problem): string {
    const from = earliest ? say(earliest) : '';
    return {
      'wrong-form': '',
      'too-little-notice': '<strong>Too little notice.</strong> You must get two months. Counting from ' + say(notice.served) + ', the new rent could start on ' + from + ' at the earliest.',
      'first-year': '<strong>Too soon in your tenancy.</strong> The rent cannot go up in the first 52 weeks, so not before ' + from + '.',
      'too-soon-after-last': '<strong>Too soon after the last rise.</strong> It could not go up again before ' + from + '.',
      'wrong-day': '<strong>Wrong day.</strong> The new rent must start on the first day of a rent period. The next one after their date is ' + from + '.',
    }[kind];
  }

  function dates(): string {
    if (!result.earliestStart) return '';
    const rows: { day: Day; text: string; kind?: string }[] = [
      { day: notice.served, text: 'You got the notice' },
      { day: addMonths(notice.served, 2), text: 'Two months’ notice is up' },
      { day: notice.newRentStarts, text: '<strong>The date your landlord chose</strong>', kind: 'theirs' },
    ];
    if (result.problems.length) rows.push({ day: result.earliestStart, text: 'First date that would have met every rule', kind: 'late' });
    if (!result.tribunal!.passed) rows.push({ day: result.tribunal!.lastDay, text: 'Last day for the tribunal to get a challenge' });
    rows.sort((a, b) => a.day.localeCompare(b.day));
    return '<h3>The dates in order</h3><ol class="dates">' + rows.map(r => '<li class="' + (r.kind ?? '') + '"><time datetime="' + r.day + '">' + say(r.day) + '</time><span>' + r.text + '</span></li>').join('') + '</ol>';
  }

  function whatNext(): string {
    const { tribunal } = result;
    if (!tribunal) return result.verdict === 'problem' ? '<h3>What to do</h3><ul><li>Keep paying ' + money(rentNow) + ' ' + EVERY[notice.period] + ', on time.</li><li>Send the letter below and keep a copy.</li><li>If you are later given Form 4A, come back and check it.</li></ul>' : '';
    if (tribunal.passed)
      return '<h3>What to do</h3>' + paragraphs('The start date in the notice has passed, so it is normally too late to apply to the tribunal. ' + link('https://england.shelter.org.uk/get_help', 'Talk to Shelter') + ' before you decide what to pay.');
    const first = result.verdict === 'problem' ? 'Send the letter below and keep a copy.' : result.verdict === 'get-advice' ? 'Get advice soon, so there is time to act.' : 'Compare the new rent with similar homes below. If it is more, send the letter.';
    return '<h3>What to do</h3><ol><li>' + first + '</li><li>If you do not agree it in writing, ' + link(APPLY, 'apply to the tribunal') + '. It must get your application by ' + say(tribunal.lastDay) + '. It costs £47, and you may get ' + link('https://www.gov.uk/get-help-with-court-fees', 'help with the fee') + '.</li><li>Tell your landlord you have applied. Keep paying your rent now until there is a decision.</li></ol>'
      + paragraphs('The tribunal cannot make you pay more than the ' + money(rentNew) + ' in the notice.')
      + '<div class="actions"><button type="button" id="remind">Add the last day to my calendar</button></div>';
  }

  function comparePart(): string {
    const boxes = [1, 2, 3, 4, 5].map(n => '<span class="amount"><span aria-hidden="true">£</span><input inputmode="decimal" autocomplete="off" aria-label="Rent of similar home ' + n + '"></span>').join('');
    return '<h3>Is it more than similar homes?</h3><p>Find at least three homes nearby with the same number of bedrooms and in similar condition. Enter what each one costs ' + EVERY[notice.period] + '. What people really pay is stronger evidence than adverts.</p><div id="compare" class="similar">' + boxes + '</div><p id="compared" role="status"></p>';
  }

  function letterPart(text: string): string {
    return '<h3><label for="letter">Letter to your landlord</label></h3><p>Fill in the parts in [square brackets] before you send it.</p><textarea id="letter" spellcheck="true">' + text.replaceAll('&', '&amp;').replaceAll('<', '&lt;') + '</textarea><div class="actions"><button type="button" id="copy">Copy the letter</button><span id="copied" role="status"></span></div>';
  }
}
