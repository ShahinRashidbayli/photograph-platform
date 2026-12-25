import type { TranslationKey, useTranslation } from '@/lib/i18n';
import type { Contract } from '@/hooks/useContracts';
import type { getColors } from '@/lib/design-tokens';

type I18n = ReturnType<typeof useTranslation>;

/**
 * The line under a contract's title: who it is for, and how far it got.
 *
 * <p>Every status but SIGNED used to read "Sent to {name}", so a draft nobody
 * had sent claimed it had been, and so did a withdrawn one. The badge beside it
 * names the status; this line has to agree with it. Shared by the booking
 * detail and the contracts screen, which had the same copy twice.
 */
export function contractSubline(
  contract: Pick<Contract, 'status' | 'recipientName' | 'signerName' | 'signedAt'>,
  t: (_key: TranslationKey, _params?: Record<string, string>) => string,
  format: Pick<I18n['format'], 'monthDayYear'>
): string {
  const name = { name: contract.recipientName };
  switch (contract.status) {
    case 'SIGNED':
      // signedAt is set whenever the status is SIGNED; the fallback only keeps
      // a malformed row from rendering a date that is not there. The signer's
      // name is in the line because "Signed on 24 Dec" alone made two signed
      // contracts read the same.
      return contract.signedAt
        ? t('contracts.signedOn', signedOnParams(contract, contract.signedAt, format))
        : t('contracts.sentTo', name);
    case 'DRAFT':
      return t('contracts.draftFor', name);
    case 'CANCELLED':
      return t('contracts.withdrawnFor', name);
    default:
      return t('contracts.sentTo', name);
  }
}

/**
 * The parameters of `contracts.signedOn`: the name the customer typed when
 * signing, or the recipient's for a row signed before that was stored.
 */
export function signedOnParams(
  contract: Pick<Contract, 'recipientName' | 'signerName'>,
  signedAt: string,
  format: Pick<I18n['format'], 'monthDayYear'>
): { name: string; date: string } {
  return {
    name: contract.signerName?.trim() || contract.recipientName,
    date: format.monthDayYear(signedAt),
  };
}

/** The badge colour for a contract's status: signed done, sent waiting, the rest quiet. */
export function contractStatusTone(
  status: Contract['status'],
  c: ReturnType<typeof getColors>
): string {
  switch (status) {
    case 'SIGNED':
      return c.successText;
    case 'SENT':
      return c.warningText;
    default:
      return c.textMuted;
  }
}
