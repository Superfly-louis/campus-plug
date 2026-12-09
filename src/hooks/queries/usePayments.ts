import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  createPayment,
  getLatestPayment,
  getPaymentTerms,
  submitPaymentCode,
  verifyPayment,
  type CreatePaymentInput,
} from '@/lib/api/payments';

import { queryKeys } from '@/hooks/queries/keys';

export function useLatestPayment(orderId: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.payments.latest(orderId),
    enabled: enabled && orderId.length > 0,
    queryFn: () => getLatestPayment(orderId),
  });
}

export function usePaymentTerms(enabled = true) {
  return useQuery({
    queryKey: queryKeys.payments.terms,
    enabled,
    queryFn: getPaymentTerms,
  });
}

export function useCreatePayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePaymentInput) => createPayment(input),
    onSuccess: async (_checkout, input) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.orders.all });
      await queryClient.invalidateQueries({ queryKey: queryKeys.payments.latest(input.orderId) });
      await queryClient.invalidateQueries({ queryKey: queryKeys.charges.all });
    },
  });
}

export function useSubmitPaymentCode() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { orderId: string; otp: string }) => submitPaymentCode(input.orderId, input.otp),
    onSuccess: async (_result, input) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.orders.all });
      await queryClient.invalidateQueries({ queryKey: queryKeys.payments.latest(input.orderId) });
      await queryClient.invalidateQueries({ queryKey: queryKeys.charges.all });
    },
  });
}

export function useVerifyPayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (orderId: string) => verifyPayment(orderId),
    onSuccess: async (_check, orderId) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.orders.all });
      await queryClient.invalidateQueries({ queryKey: queryKeys.payments.latest(orderId) });
      await queryClient.invalidateQueries({ queryKey: queryKeys.charges.all });
    },
  });
}
