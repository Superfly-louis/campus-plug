import { Icon } from '@/components/ui/Icon';
import { icon } from '@/constants/theme';

export type ReceiptState = 'sent' | 'delivered' | 'read';

const labels: Record<ReceiptState, string> = {
  sent: 'Sent',
  delivered: 'Delivered',
  read: 'Read',
};

type ReceiptMarksProps = {
  state: ReceiptState;
  /** On the violet chat bubble, where the ink colours are too dark. */
  onViolet?: boolean;
};

export function receiptState(read: boolean, online: boolean): ReceiptState {
  if (read) return 'read';
  if (online) return 'delivered';
  return 'sent';
}

export function ReceiptMarks({ state, onViolet = false }: ReceiptMarksProps) {
  const read = onViolet ? 'primary' : 'primaryInk';
  const unread = onViolet ? 'onVioletMuted' : 'lilacInk';
  return (
    <Icon
      accessibilityLabel={labels[state]}
      color={state === 'read' ? read : unread}
      name={state === 'sent' ? 'check' : 'check-check'}
      size={icon.sm}
      strokeWidth={2.6}
    />
  );
}
