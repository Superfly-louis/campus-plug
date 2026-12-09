import * as Crypto from 'expo-crypto';
import { Image } from 'expo-image';
import { Redirect, router, useNavigation } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';

import { MarketplaceState } from '@/components/marketplace/MarketplaceState';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { IconButton } from '@/components/ui/IconButton';
import { InlineError } from '@/components/ui/InlineError';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { categoryVisual } from '@/constants/categories';
import { colors, layout, limits, marketplace, radius, spacing, typography } from '@/constants/theme';
import { queryKeys } from '@/hooks/queries/keys';
import { useCategories } from '@/hooks/queries/useCategories';
import { addProductImage, createProduct, deleteProduct } from '@/lib/api/products';
import { useAuth } from '@/lib/auth';
import { toFriendlyError } from '@/lib/errors';
import { compressImage, pickImages, uploadImage } from '@/lib/images';
import { useThemeMode } from '@/lib/themeMode';
import { categoryIdSchema, fieldError, productPriceSchema, productTitleSchema } from '@/lib/validation';

type Row = {
  id: string;
  uri: string;
  title: string;
  price: string;
  categoryId: string;
  ownCategory: boolean;
  uploadError: string | null;
  held: boolean;
};

type RowProblems = {
  title: string | null;
  price: string | null;
  category: string | null;
};

function rowProblems(row: Row): RowProblems {
  return {
    title: fieldError(productTitleSchema, row.title),
    price: fieldError(productPriceSchema, row.price),
    category: fieldError(categoryIdSchema, row.categoryId),
  };
}

function readyRow(row: Row): boolean {
  const problems = rowProblems(row);
  return !problems.title && !problems.price && !problems.category;
}

export default function BulkListScreen() {
  useThemeMode();
  const { vendor, session } = useAuth();
  if (!vendor || !session?.user.id) return <Redirect href="/vendor/apply" />;
  if (vendor.status !== 'approved') return <Redirect href="/my-shop" />;
  return <BulkList userId={session.user.id} vendorId={vendor.id} />;
}

function BulkList({ userId, vendorId }: { userId: string; vendorId: string }) {
  useThemeMode();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const categories = useCategories();
  const rowsRef = useRef<Row[]>([]);
  const savingRef = useRef(false);
  const leave = useRef(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [sharedCategory, setSharedCategory] = useState('');
  const [pickerFor, setPickerFor] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const [picking, setPicking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const busy = picking || saving;
  const room = limits.bulkProductMax - rows.length;
  const shared = categories.data?.find((category) => category.id === sharedCategory);
  const sharedLabel = shared ? categoryVisual(shared.slug, shared.name).label : 'Choose a category';
  const sharedError = tried && rows.length > 0 ? fieldError(categoryIdSchema, sharedCategory) : null;

  function commit(next: Row[]) {
    rowsRef.current = next;
    setRows(next);
  }

  useEffect(() => {
    const nav = navigation as unknown as {
      addListener: (
        type: 'beforeRemove',
        listener: (event: {
          preventDefault: () => void;
          data: { action: Parameters<typeof navigation.dispatch>[0] };
        }) => void,
      ) => () => void;
    };
    return nav.addListener('beforeRemove', (event) => {
      if (leave.current || rowsRef.current.length === 0) return;
      event.preventDefault();
      if (savingRef.current) {
        Alert.alert('Upload in progress', 'Wait until this batch finishes listing.');
        return;
      }
      Alert.alert('Leave without listing?', 'Products still on this screen will not be saved.', [
        { text: 'Stay', style: 'cancel' },
        {
          text: 'Leave',
          style: 'destructive',
          onPress: () => {
            leave.current = true;
            navigation.dispatch(event.data.action);
          },
        },
      ]);
    });
  }, [navigation, rows.length, saving]);

  function applyShared(categoryId: string) {
    setSharedCategory(categoryId);
    commit(
      rowsRef.current.map((row) =>
        row.ownCategory ? row : { ...row, categoryId, uploadError: row.held ? row.uploadError : null },
      ),
    );
  }

  function applyRowCategory(rowId: string, categoryId: string) {
    setSharedCategory(categoryId);
    commit(
      rowsRef.current.map((row) => {
        if (row.id === rowId) {
          return { ...row, categoryId, ownCategory: true, uploadError: row.held ? row.uploadError : null };
        }
        if (!row.ownCategory && row.categoryId.length === 0) return { ...row, categoryId };
        return row;
      }),
    );
  }

  async function addPhotos() {
    if (busy || room < 1) return;
    setError(null);
    setNotice(null);
    setPicking(true);
    const added: Row[] = [];
    let skipped = 0;
    try {
      const uris = await pickImages(room);
      for (let index = 0; index < uris.length; index += 1) {
        const uri = uris[index];
        if (!uri) continue;
        setProgress(`Preparing photo ${index + 1} of ${uris.length}`);
        try {
          const compressed = await compressImage(uri, 'product');
          added.push({
            id: Crypto.randomUUID(),
            uri: compressed,
            title: '',
            price: '',
            categoryId: sharedCategory,
            ownCategory: false,
            uploadError: null,
            held: false,
          });
        } catch {
          skipped += 1;
        }
      }
    } catch (caught) {
      setError(toFriendlyError(caught));
    } finally {
      if (added.length > 0) commit([...rowsRef.current, ...added].slice(0, limits.bulkProductMax));
      if (skipped > 0) {
        setError(skipped === 1 ? '1 photo could not be prepared.' : `${skipped} photos could not be prepared.`);
      }
      setPicking(false);
      setProgress(null);
    }
  }

  function patchRow(id: string, patch: Partial<Pick<Row, 'title' | 'price'>>) {
    commit(
      rowsRef.current.map((row) =>
        row.id === id ? { ...row, ...patch, uploadError: row.held ? row.uploadError : null } : row,
      ),
    );
  }

  function removeRow(id: string) {
    if (busy) return;
    commit(rowsRef.current.filter((row) => row.id !== id));
  }

  async function publishRow(row: Row): Promise<boolean> {
    let createdId: string | null = null;
    try {
      const created = await createProduct({
        vendorId,
        title: row.title,
        description: '',
        price: row.price,
        categoryId: row.categoryId,
        isAvailable: true,
        status: 'active',
      });
      createdId = created.id;
      const storagePath = await uploadImage('product-images', userId, row.uri);
      await addProductImage({ productId: created.id, storagePath, position: 0 });
      return true;
    } catch (caught) {
      const reason = toFriendlyError(caught);
      if (createdId) {
        try {
          await deleteProduct(createdId);
        } catch {
          commit(
            rowsRef.current.map((item) =>
              item.id === row.id
                ? {
                    ...item,
                    uploadError: `${reason} This listing is still in My Shop. Delete it there before you try again.`,
                    held: true,
                  }
                : item,
            ),
          );
          return false;
        }
      }
      commit(
        rowsRef.current.map((item) => (item.id === row.id ? { ...item, uploadError: reason } : item)),
      );
      return false;
    }
  }

  async function listAll() {
    if (savingRef.current || rowsRef.current.length === 0) return;
    setTried(true);
    setNotice(null);
    setError(null);
    const ready = rowsRef.current.filter((row) => readyRow(row) && !row.held);
    if (ready.length === 0) return;

    savingRef.current = true;
    setSaving(true);
    let listed = 0;
    try {
      for (let index = 0; index < ready.length; index += 1) {
        const row = ready[index];
        if (!row) continue;
        setProgress(`Listing ${index + 1} of ${ready.length}`);
        const ok = await publishRow(row);
        if (!ok) continue;
        listed += 1;
        commit(rowsRef.current.filter((item) => item.id !== row.id));
      }
    } finally {
      if (listed > 0) await queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
      const left = rowsRef.current.length;
      savingRef.current = false;
      setSaving(false);
      setProgress(null);
      if (leave.current) return;
      if (left === 0) {
        leave.current = true;
        router.back();
        return;
      }
      if (listed > 0) {
        const noun = listed === 1 ? '1 product listed.' : `${listed} products listed.`;
        setNotice(`${noun} Finish the ones still here, then list again.`);
      }
    }
  }

  return (
    <Screen scroll>
      <Text style={typography.h1}>Add many</Text>
      <Text style={[typography.body, { color: colors.inkMuted }]}>
        Each photo becomes one product. Add a title and a price. Up to {limits.bulkProductMax} at a time.
      </Text>
      <View style={{ gap: spacing.xs }}>
        <Text style={typography.bodyMedium}>Category</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={sharedLabel}
          disabled={busy || rows.length === 0}
          onPress={() => setPickerFor('shared')}
          style={{
            minHeight: layout.minTouchTarget,
            paddingHorizontal: spacing.md,
            borderRadius: radius.pill,
            borderWidth: layout.borderWidth,
            borderColor: sharedError ? colors.danger : colors.border,
            backgroundColor: colors.surfaceAlt,
            justifyContent: 'center',
          }}
        >
          <Text style={typography.body}>{sharedLabel}</Text>
        </Pressable>
        <Text style={[typography.bodySmall, { color: colors.inkMuted }]}>
          This category is used for every product until you change one.
        </Text>
        {sharedError ? <InlineError message={sharedError} /> : null}
      </View>
      {rows.length === 0 ? (
        <Card>
          <Text style={typography.body}>Choose photos from your gallery. One photo is one product.</Text>
          <Button label={picking ? 'Preparing photos' : 'Choose photos'} loading={picking} onPress={() => void addPhotos()} />
        </Card>
      ) : (
        <Button
          disabled={busy || room < 1}
          label={room < 1 ? `${limits.bulkProductMax} photos added` : 'Add more photos'}
          loading={picking}
          onPress={() => void addPhotos()}
          variant="secondary"
        />
      )}
      {rows.map((row, index) => {
        const problems = tried ? rowProblems(row) : { title: null, price: null, category: null };
        const selected = categories.data?.find((category) => category.id === row.categoryId);
        const categoryLabel = selected ? categoryVisual(selected.slug, selected.name).label : 'Choose a category';
        return (
          <Card key={row.id}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
              <Image
                accessibilityLabel={`Photo ${index + 1}`}
                contentFit="cover"
                source={{ uri: row.uri }}
                style={{
                  width: marketplace.miniImageHeight,
                  height: marketplace.miniImageHeight,
                  borderRadius: radius.lg,
                  backgroundColor: colors.surfaceAlt,
                }}
              />
              <Text style={[typography.bodyMedium, { flex: 1 }]}>Product {index + 1}</Text>
              <IconButton
                accessibilityLabel={`Remove product ${index + 1}`}
                color="danger"
                disabled={busy}
                name="x"
                onPress={() => removeRow(row.id)}
              />
            </View>
            <TextField
              autoCapitalize="sentences"
              editable={!busy}
              error={problems.title ?? undefined}
              label="Title"
              onChangeText={(title) => patchRow(row.id, { title })}
              value={row.title}
            />
            <TextField
              editable={!busy}
              error={problems.price ?? undefined}
              keyboardType="decimal-pad"
              label="Price"
              onChangeText={(price) => patchRow(row.id, { price })}
              value={row.price}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Category for product ${index + 1}, ${categoryLabel}`}
              disabled={busy}
              onPress={() => setPickerFor(row.id)}
              style={{
                minHeight: layout.minTouchTarget,
                paddingHorizontal: spacing.md,
                borderRadius: radius.pill,
                borderWidth: layout.borderWidth,
                borderColor: problems.category ? colors.danger : colors.border,
                backgroundColor: colors.surfaceAlt,
                justifyContent: 'center',
              }}
            >
              <Text style={typography.body}>{categoryLabel}</Text>
            </Pressable>
            {problems.category ? <InlineError message={problems.category} /> : null}
            {row.uploadError ? <InlineError message={row.uploadError} /> : null}
          </Card>
        );
      })}
      {progress ? <Text style={typography.body}>{progress}</Text> : null}
      {notice ? <Text style={typography.body}>{notice}</Text> : null}
      {error ? <InlineError message={error} /> : null}
      {rows.length > 0 ? (
        <Button disabled={picking} label="List all" loading={saving} onPress={() => void listAll()} />
      ) : null}
      <Modal animationType="fade" transparent visible={pickerFor !== null} onRequestClose={() => setPickerFor(null)}>
        <View style={{ flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' }}>
          <Pressable accessibilityLabel="Close categories" onPress={() => setPickerFor(null)} style={{ flex: 1 }} />
          <View
            style={{
              maxHeight: '85%',
              backgroundColor: colors.background,
              borderTopLeftRadius: radius.xl,
              borderTopRightRadius: radius.xl,
              padding: spacing.lg,
              paddingBottom: insets.bottom + spacing.lg,
              gap: spacing.md,
            }}
          >
            <Text style={typography.h2}>Category</Text>
            {categories.isPending ? (
              <MarketplaceState status="loading" />
            ) : categories.isError ? (
              <MarketplaceState
                message={toFriendlyError(categories.error)}
                onRetry={() => {
                  void categories.refetch();
                }}
                status="error"
              />
            ) : (
              <ScrollView contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
                {(categories.data ?? []).map((category) => {
                  const visual = categoryVisual(category.slug, category.name);
                  const active =
                    pickerFor === 'shared'
                      ? sharedCategory === category.id
                      : rows.find((row) => row.id === pickerFor)?.categoryId === category.id;
                  return (
                    <Chip
                      active={active}
                      key={category.id}
                      label={visual.label}
                      onPress={() => {
                        if (pickerFor === 'shared') applyShared(category.id);
                        else if (pickerFor) applyRowCategory(pickerFor, category.id);
                        setPickerFor(null);
                      }}
                    />
                  );
                })}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </Screen>
  );
}
