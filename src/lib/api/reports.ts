import * as Linking from 'expo-linking';

import { SUPPORT_URL } from '@/constants/config';
import { supabase } from '@/lib/supabase';

export type ReportTarget = 'product' | 'shop';

export const reportReasons = [
  'Scam or fraud',
  'Inappropriate content',
  'Wrong or misleading listing',
  'Harassment',
  'Something else',
] as const;

export type ReportReason = (typeof reportReasons)[number];

export async function reportContent(input: {
  targetType: ReportTarget;
  targetId: string;
  reason: ReportReason;
  details?: string;
}): Promise<void> {
  const details = input.details?.trim() ? input.details.trim() : null;
  const { error } = await supabase.rpc('report_content', {
    p_target_type: input.targetType,
    p_target_id: input.targetId,
    p_reason: input.reason,
    p_details: details,
  });
  if (!error) return;

  // Until the reports migration is applied, still give Apple a working report path.
  const missing =
    /report_content|could not find the function|schema cache/i.test(error.message) ||
    error.code === 'PGRST202';
  if (!missing) throw error;

  const body = [
    `Report type: ${input.targetType}`,
    `ID: ${input.targetId}`,
    `Reason: ${input.reason}`,
    details ? `Details: ${details}` : null,
  ]
    .filter(Boolean)
    .join('\n');
  const url = SUPPORT_URL.includes('wa.me')
    ? `${SUPPORT_URL}${SUPPORT_URL.includes('?') ? '&' : '?'}text=${encodeURIComponent(body)}`
    : SUPPORT_URL;
  await Linking.openURL(url);
}
