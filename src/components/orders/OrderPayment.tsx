import * as WebBrowser from 'expo-web-browser';
import { useEffect, useRef, useState } from 'react';
import { AppState, Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PriceText } from '@/components/marketplace/PriceText';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { InlineError } from '@/components/ui/InlineError';
import { TextField } from '@/components/ui/TextField';
import { radius, spacing } from '@/constants/theme';
import { useCreatePayment, useLatestPayment, useSubmitPaymentCode, useVerifyPayment } from '@/hooks/queries/usePayments';
import type { OrderSummary } from '@/lib/api/orders';
import type { MobileMoneyProvider } from '@/lib/api/payments';
import { toFriendlyError } from '@/lib/errors';
import { formatPesewas } from '@/lib/format';
import { useTheme } from '@/lib/themeMode';
import { phoneSchema } from '@/lib/validation';

const wallets: readonly { id: MobileMoneyProvider; label: string }[] = [
  { id: 'mtn', label: 'MTN MoMo' },
  { id: 'vod', label: 'Telecel Cash' },
  { id: 'atl', label: 'AT Money' },
];

const promptWindowMs = 180_000;

type OrderPaymentProps = {
  order: OrderSummary;
  isBuyer: boolean;
  isVendor: boolean;
};

type BuyerPayState = 'awaiting' | 'confirming' | 'paid' | 'failed' | 'expired' | 'refund_pending' | 'refunded';

function useTimeLeft(dueAt: string | null): number | null {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!dueAt) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [dueAt]);
  if (!dueAt) return null;
  const due = Date.parse(dueAt);
  if (!Number.isFinite(due)) return null;
  return due - now;
}

function countdown(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

function FeeLine({ label, pesewas }: { label: string; pesewas: number | null }) {
  const { typography } = useTheme();
  if (pesewas == null) return null;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
      <Text style={typography.body}>{label}</Text>
      <Text style={typography.bodyMedium}>{formatPesewas(pesewas)}</Text>
    </View>
  );
}

export function OrderPayment({ order, isBuyer, isVendor }: OrderPaymentProps) {
  const { colors, typography } = useTheme();
  const online = order.paymentMethod === 'paystack';
  const timeLeft = useTimeLeft(online ? order.paymentDueAt : null);
  const payment = useLatestPayment(order.id, online);
  const insets = useSafeAreaInsets();
  const create = useCreatePayment();
  const submitCode = useSubmitPaymentCode();
  const verify = useVerifyPayment();
  const [phase, setPhase] = useState<'idle' | 'confirming'>('idle');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [wallet, setWallet] = useState<MobileMoneyProvider | ''>('');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [needsCode, setNeedsCode] = useState(false);
  const [sheetError, setSheetError] = useState<string | null>(null);
  const [payError, setPayError] = useState<string | null>(null);
  const waitingForReturn = useRef(false);
  const promptStarted = useRef<number | null>(null);
  const verifyPayment = verify.mutate;

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active' || !waitingForReturn.current) return;
      waitingForReturn.current = false;
      setPhase('confirming');
      verifyPayment(order.id, {
        onError: (error) => setPayError(toFriendlyError(error)),
        onSettled: () => setPhase('idle'),
      });
    });
    return () => subscription.remove();
  }, [order.id, verifyPayment]);

  const momoWaiting =
    isBuyer &&
    online &&
    order.paymentStatus === 'pending' &&
    payment.data?.status === 'pending' &&
    payment.data.authorizationUrl == null;

  useEffect(() => {
    if (!momoWaiting) {
      promptStarted.current = null;
      return undefined;
    }
    if (promptStarted.current == null) promptStarted.current = Date.now();
    const timer = setInterval(() => {
      const started = promptStarted.current ?? Date.now();
      if (Date.now() - started > promptWindowMs) {
        setPayError('The prompt was not approved in time. Try again.');
        return;
      }
      verifyPayment(order.id);
    }, 5000);
    return () => clearInterval(timer);
  }, [momoWaiting, order.id, verifyPayment]);

  if (!online) return null;

  const windowClosed = timeLeft != null && timeLeft <= 0;
  const paid = order.paymentStatus === 'paid';
  const attempt = payment.data;
  const failedAttempt = attempt?.status === 'failed' || attempt?.status === 'abandoned';

  let buyerState: BuyerPayState | null = null;
  if (order.paymentStatus === 'refund_pending') buyerState = 'refund_pending';
  else if (order.paymentStatus === 'refunded') buyerState = 'refunded';
  else if (paid) buyerState = 'paid';
  else if (order.status === 'cancelled' && windowClosed) buyerState = 'expired';
  else if (order.status === 'accepted' && windowClosed) buyerState = 'expired';
  else if (phase === 'confirming' || order.paymentStatus === 'pending') buyerState = 'confirming';
  else if (order.status === 'accepted' && (order.paymentStatus === 'failed' || failedAttempt)) buyerState = 'failed';
  else if (order.status === 'accepted' && order.paymentStatus === 'unpaid') buyerState = 'awaiting';

  function openSheet() {
    setSheetError(null);
    setPayError(null);
    setSheetOpen(true);
  }

  async function sendPrompt() {
    setSheetError(null);
    if (!wallet) {
      setSheetError('Choose MTN, Telecel, or AT Money.');
      return;
    }
    const parsed = phoneSchema.safeParse(phone);
    if (!parsed.success) {
      setSheetError(parsed.error.issues[0]?.message ?? 'Enter a Ghana mobile money number.');
      return;
    }
    try {
      const started = await create.mutateAsync({
        orderId: order.id,
        channel: 'mobile_money',
        phone: parsed.data,
        provider: wallet,
      });
      setPhone('');
      setSheetOpen(false);
      setNeedsCode(started.kind === 'otp');
      promptStarted.current = Date.now();
      setPhase('confirming');
      if (started.kind === 'paid') {
        setPhase('confirming');
        verifyPayment(order.id, {
          onError: (error) => setPayError(toFriendlyError(error)),
          onSettled: () => setPhase('idle'),
        });
      }
    } catch (error) {
      setSheetError(toFriendlyError(error));
    }
  }

  async function sendCode() {
    const otp = code.trim();
    if (!/^\d{4,10}$/.test(otp)) {
      setPayError('Enter the code from your phone.');
      return;
    }
    setPayError(null);
    try {
      const started = await submitCode.mutateAsync({ orderId: order.id, otp });
      setCode('');
      setNeedsCode(started.kind === 'otp');
      if (started.kind === 'paid' || started.kind === 'prompt') {
        setPhase('confirming');
        verifyPayment(order.id, {
          onError: (error) => setPayError(toFriendlyError(error)),
          onSettled: () => setPhase('idle'),
        });
      }
    } catch (error) {
      setPayError(toFriendlyError(error));
    }
  }

  async function payWithCard() {
    setSheetError(null);
    setPayError(null);
    try {
      const checkout = await create.mutateAsync({ orderId: order.id, channel: 'card' });
      if (checkout.kind !== 'card') throw new Error('Paystack request failed');
      setSheetOpen(false);
      waitingForReturn.current = true;
      const result = await WebBrowser.openBrowserAsync(checkout.authorizationUrl);
      if (result.type !== 'opened') {
        waitingForReturn.current = false;
        setPhase('confirming');
        verifyPayment(order.id, {
          onError: (error) => setPayError(toFriendlyError(error)),
          onSettled: () => setPhase('idle'),
        });
      }
    } catch (error) {
      waitingForReturn.current = false;
      setSheetError(toFriendlyError(error));
    }
  }

  const expiredCopy =
    order.status === 'cancelled'
      ? 'This order was cancelled because payment was not received.'
      : 'The payment window has closed.';
  const clock = timeLeft == null ? null : countdown(timeLeft);
  const showVendorWait =
    isVendor &&
    order.status === 'accepted' &&
    !paid &&
    buyerState !== 'refund_pending' &&
    buyerState !== 'refunded' &&
    buyerState !== 'expired';
  const showBuyer = isBuyer && buyerState != null;

  if (
    !showBuyer &&
    !showVendorWait &&
    !(isVendor && (paid || buyerState === 'refund_pending' || buyerState === 'refunded' || buyerState === 'expired'))
  ) {
    return null;
  }

  return (
    <>
    <Card>
      {showVendorWait ? (
        <View style={{ gap: spacing.xxs }}>
          <Text style={typography.bodyMedium}>Waiting for the buyer to pay</Text>
          {clock ? <Text style={typography.body}>{`Time left ${clock}`}</Text> : null}
        </View>
      ) : null}
      {isVendor && buyerState === 'expired' ? (
        <Text style={typography.body}>{expiredCopy}</Text>
      ) : null}
      {isVendor && paid ? (
        <View style={{ gap: spacing.sm }}>
          <Badge label="Paid online" tone="lime" />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
            <Text style={typography.body}>Order total</Text>
            <PriceText amount={order.totalAmount} />
          </View>
          <FeeLine label="Platform charge" pesewas={attempt?.platformFeePesewas ?? null} />
          <FeeLine label="Paystack fee" pesewas={attempt?.paystackFeePesewas ?? null} />
          <FeeLine label="You receive" pesewas={attempt?.vendorAmountPesewas ?? null} />
        </View>
      ) : null}
      {isVendor && buyerState === 'refund_pending' ? <Text style={typography.body}>Refund pending</Text> : null}
      {isVendor && buyerState === 'refunded' ? <Text style={typography.body}>Refunded</Text> : null}
      {showBuyer && buyerState === 'awaiting' ? (
        <View style={{ gap: spacing.sm }}>
          <Text style={typography.bodyMedium}>Awaiting payment</Text>
          {clock ? <Text style={typography.body}>{`Pay within ${clock}`}</Text> : null}
          <Button label="Pay now" loading={create.isPending} onPress={openSheet} />
        </View>
      ) : null}
      {showBuyer && buyerState === 'confirming' && (momoWaiting || phase === 'confirming') && !attempt?.authorizationUrl ? (
        <View style={{ gap: spacing.sm }}>
          <Text style={typography.bodyMedium}>Approve the prompt on your phone</Text>
          <Text style={typography.body}>Enter your mobile money PIN on the prompt. Campus Plug never sees it.</Text>
          {needsCode ? (
            <TextField
              autoComplete="one-time-code"
              keyboardType="number-pad"
              label="Code"
              onChangeText={setCode}
              value={code}
            />
          ) : null}
          {needsCode ? (
            <Button label="Submit code" loading={submitCode.isPending} onPress={() => void sendCode()} />
          ) : null}
          <Button label="Try again" onPress={openSheet} variant="secondary" />
        </View>
      ) : null}
      {showBuyer && buyerState === 'confirming' && (attempt?.authorizationUrl != null || phase !== 'confirming') && !momoWaiting ? (
        <Text style={typography.bodyMedium}>Confirming payment…</Text>
      ) : null}
      {showBuyer && buyerState === 'paid' ? <Text style={typography.bodyMedium}>Paid</Text> : null}
      {showBuyer && buyerState === 'failed' ? (
        <View style={{ gap: spacing.sm }}>
          <Text style={typography.bodyMedium}>Payment failed</Text>
          <Button label="Try again" loading={create.isPending} onPress={openSheet} />
        </View>
      ) : null}
      {showBuyer && buyerState === 'expired' ? (
        <Text style={typography.body}>{expiredCopy}</Text>
      ) : null}
      {showBuyer && buyerState === 'refund_pending' ? <Text style={typography.bodyMedium}>Refund pending</Text> : null}
      {showBuyer && buyerState === 'refunded' ? <Text style={typography.bodyMedium}>Refunded</Text> : null}
      {payError ? <InlineError message={payError} /> : null}
    </Card>
    <Modal animationType="fade" transparent visible={sheetOpen} onRequestClose={() => setSheetOpen(false)}>
      <View style={{ flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' }}>
        <Pressable accessibilityLabel="Close payment" onPress={() => setSheetOpen(false)} style={{ flex: 1 }} />
        <View
          style={{
            backgroundColor: colors.background,
            borderTopLeftRadius: radius.xl,
            borderTopRightRadius: radius.xl,
            padding: spacing.lg,
            paddingBottom: insets.bottom + spacing.lg,
            gap: spacing.md,
          }}
        >
          <Text style={typography.h2}>Pay with mobile money</Text>
          <Text style={typography.body}>A prompt goes to your phone. You approve it there.</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
            {wallets.map((item) => (
              <Chip
                active={wallet === item.id}
                key={item.id}
                label={item.label}
                onPress={() => setWallet(item.id)}
              />
            ))}
          </View>
          <TextField
            autoComplete="tel"
            keyboardType="phone-pad"
            label="Wallet number"
            onChangeText={setPhone}
            placeholder="0240000000"
            textContentType="telephoneNumber"
            value={phone}
          />
          {sheetError ? <InlineError message={sheetError} /> : null}
          <Button label="Send prompt" loading={create.isPending && sheetOpen} onPress={() => void sendPrompt()} />
          <Button
            label="Pay with card"
            loading={create.isPending && sheetOpen}
            onPress={() => void payWithCard()}
            variant="secondary"
          />
        </View>
      </View>
    </Modal>
    </>
  );
}
