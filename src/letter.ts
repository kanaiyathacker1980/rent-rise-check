import { compare } from './compare.ts';
import type { Notice, ProblemKind, Result } from './rules.ts';
import { EVERY, money, say } from './words.ts';

/** A letter to the landlord that fits the result, or null when the person should get advice before writing. */
export function writeLetter(notice: Notice, result: Result, rentNow: number, rentNew: number, similar: number[] = []): string | null {
  if (result.verdict === 'get-advice' || result.tribunal?.passed) return null;
  const now = money(rentNow) + ' ' + EVERY[notice.period];
  const next = money(rentNew) + ' ' + EVERY[notice.period];
  const body = result.verdict === 'no-problem-found' ? askForLess() : notice.how === 'other' ? noForm() : missedRules();
  return ['Dear [landlord or agent],', 'Rent increase for [your address]', ...body, 'Yours sincerely,', '[your name]'].join('\n\n');

  function askForLess(): string[] {
    const compared = compare(rentNew, similar);
    const reasons = compared && compared.middle < rentNew
      ? 'I have found similar homes nearby at ' + new Intl.ListFormat('en-GB').format(similar.toSorted((a, b) => a - b).map(money)) + ' ' + EVERY[notice.period] + '.'
      : 'My reasons are: [for example, what similar homes nearby are let for, or repairs that are needed].';
    return [
      'Thank you for your notice dated ' + say(notice.served) + ', proposing to raise my rent from ' + now + ' to ' + next + ' from ' + say(notice.newRentStarts) + '.',
      'I would like to stay in my home, and I would like to agree a lower rent with you. I can offer [amount] ' + EVERY[notice.period] + '. ' + reasons,
      'If you agree, please confirm the new amount and its start date in writing before ' + say(notice.newRentStarts) + '. If we cannot agree, I can ask the First-tier Tribunal to decide the market rent before that date.',
    ];
  }
  function noForm(): string[] {
    return [
      'You contacted me on ' + say(notice.served) + ' to say that my rent is going up to ' + next + '.',
      'Since 1 May 2026, a private landlord in England can only propose a higher rent for an assured tenancy by giving notice on Form 4A, under section 13 of the Housing Act 1988. I have not been given that form, so my rent has not changed.',
      'I will continue to pay ' + now + '.',
    ];
  }
  function missedRules(): string[] {
    const why: Record<ProblemKind, string> = {
      'wrong-form': 'It is not on Form 4A.',
      'too-little-notice': 'The new rent must start at least two months after I am given the notice. I was given it on ' + say(notice.served) + '.',
      'first-year': 'The rent cannot go up until 52 weeks after the tenancy began. It began on ' + say(notice.tenancyStarted) + '.',
      'too-soon-after-last': 'Not enough time has passed since the last increase' + (notice.lastIncrease.kind === 'none' ? '' : ', on ' + say(notice.lastIncrease.date)) + '. The wait is 52 weeks, or 53 in some years.',
      'wrong-day': 'The new rent must start on the first day of a rent period, and ' + say(notice.newRentStarts) + ' is not one.',
    };
    return [
      'I have your notice proposing to raise my rent from ' + now + ' to ' + next + ' from ' + say(notice.newRentStarts) + '.',
      'I believe the notice does not follow section 13 of the Housing Act 1988, for ' + (result.problems.length > 1 ? 'these reasons' : 'this reason') + ':',
      result.problems.map(problem => '- ' + why[problem.kind]).join('\n'),
      'I will continue to pay ' + now + '. If you disagree, please tell me why in writing before ' + say(notice.newRentStarts) + ', so that I can ask the First-tier Tribunal to decide.',
    ];
  }
}
