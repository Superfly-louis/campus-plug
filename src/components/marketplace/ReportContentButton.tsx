import { useState } from 'react';
import { Alert, Modal, Pressable, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { InlineError } from '@/components/ui/InlineError';
import { TextField } from '@/components/ui/TextField';
import { layout, motion, radius, spacing } from '@/constants/theme';
import { reportContent, reportReasons, type ReportTarget } from '@/lib/api/reports';
import { toFriendlyError } from '@/lib/errors';
import { useTheme } from '@/lib/themeMode';

type ReportContentButtonProps = {
  targetType: ReportTarget;
  targetId: string;
  label?: string;
};

export function ReportContentButton({
  targetType,
  targetId,
  label = 'Report',
}: ReportContentButtonProps) {
  const { colors, typography } = useTheme();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<(typeof reportReasons)[number] | null>(null);
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function close() {
    if (busy) return;
    setOpen(false);
    setReason(null);
    setDetails('');
    setError(null);
  }

  async function submit() {
    if (!reason) {
      setError('Choose a reason.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await reportContent({
        targetType,
        targetId,
        reason,
        details: details.trim() || undefined,
      });
      setOpen(false);
      setReason(null);
      setDetails('');
      Alert.alert('Report sent', 'Thanks. We will review this.');
    } catch (caught) {
      setError(toFriendlyError(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => setOpen(true)}
        style={({ pressed }) => ({
          minHeight: layout.minTouchTarget,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: pressed ? motion.pressedOpacity : 1,
        })}
      >
        <Text style={[typography.caption, { color: colors.dangerInk }]}>{label}</Text>
      </Pressable>

      <Modal animationType="slide" onRequestClose={close} transparent visible={open}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close report"
          onPress={close}
          style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: colors.overlay }}
        >
          <Pressable
            onPress={(event) => event.stopPropagation()}
            style={{
              maxHeight: '88%',
              padding: layout.screenPadding,
              gap: spacing.md,
              borderTopLeftRadius: radius.xl,
              borderTopRightRadius: radius.xl,
              backgroundColor: colors.surface,
            }}
          >
            <Text style={typography.h2}>Report {targetType === 'product' ? 'product' : 'shop'}</Text>
            <Text style={[typography.body, { color: colors.textMuted }]}>
              Tell us what’s wrong. Our team reviews reports and can hide or remove listings.
            </Text>
            <View style={{ gap: spacing.xs }}>
              {reportReasons.map((option) => {
                const selected = reason === option;
                return (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    key={option}
                    onPress={() => setReason(option)}
                    style={({ pressed }) => ({
                      minHeight: layout.minTouchTarget,
                      paddingHorizontal: spacing.md,
                      borderRadius: radius.lg,
                      borderWidth: layout.borderWidth,
                      borderColor: selected ? colors.primaryInk : colors.border,
                      backgroundColor: selected ? colors.primarySoft : colors.surfaceAlt,
                      justifyContent: 'center',
                      opacity: pressed ? motion.pressedOpacity : 1,
                    })}
                  >
                    <Text style={typography.bodyMedium}>{option}</Text>
                  </Pressable>
                );
              })}
            </View>
            <TextField
              label="Details (optional)"
              multiline
              onChangeText={setDetails}
              placeholder="Anything else we should know"
              value={details}
            />
            {error ? <InlineError message={error} /> : null}
            <Button label="Send report" loading={busy} onPress={() => void submit()} />
            <Button disabled={busy} label="Cancel" onPress={close} variant="ghost" />
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}
