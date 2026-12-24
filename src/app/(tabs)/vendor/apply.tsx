import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { ShopLogoField } from '@/components/marketplace/ShopLogoField';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { InlineError } from '@/components/ui/InlineError';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { limits } from '@/constants/theme';
import { useCreateVendor } from '@/hooks/queries/useVendors';
import { useAuth } from '@/lib/auth';
import { toFriendlyError } from '@/lib/errors';
import { compressImage, pickImages, uploadImage } from '@/lib/images';
import { fieldError, shopDescriptionSchema, shopNameSchema } from '@/lib/validation';
import { useTheme } from '@/lib/themeMode';

export default function VendorApplyScreen() {
  const { typography } = useTheme();
  const { vendor, session } = useAuth();
  const createVendor = useCreateVendor();
  const [shopName, setShopName] = useState('');
  const [description, setDescription] = useState('');
  const [logoUri, setLogoUri] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [holding, setHolding] = useState(false);
  const [picking, setPicking] = useState(false);

  if (vendor && !sent && !holding) return <Redirect href="/my-shop" />;

  if (sent) {
    return (
      <Screen>
        <Text style={typography.h1}>Application sent</Text>
        <Text style={typography.body}>
          Your shop is under review. You can check the status from My Shop.
        </Text>
        <Button label="View status" onPress={() => router.replace('/my-shop')} />
      </Screen>
    );
  }

  const nameError = tried ? fieldError(shopNameSchema, shopName) : null;
  const descriptionError = tried ? fieldError(shopDescriptionSchema, description) : null;
  const busy = picking || holding || createVendor.isPending;

  async function chooseLogo() {
    setError(null);
    setPicking(true);
    try {
      const uris = await pickImages(1);
      const uri = uris[0];
      if (!uri) return;
      setLogoUri(await compressImage(uri, 'logo'));
    } catch (caught) {
      setError(toFriendlyError(caught));
    } finally {
      setPicking(false);
    }
  }

  async function submit() {
    setTried(true);
    setError(null);
    if (fieldError(shopNameSchema, shopName) || fieldError(shopDescriptionSchema, description)) return;
    const userId = session?.user.id;
    if (!userId) {
      setError('Sign in again, then submit your shop.');
      return;
    }
    setHolding(true);
    try {
      const logoUrl = logoUri ? await uploadImage('shop-logos', userId, logoUri) : null;
      await createVendor.mutateAsync({ shopName, description, logoUrl });
      setSent(true);
    } catch (caught) {
      setHolding(false);
      setError(toFriendlyError(caught));
    }
  }

  return (
    <Screen scroll>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <IconButton accessibilityLabel="Go back" name="chevron-left" onPress={() => router.back()} />
      </View>
      <Text style={typography.h1}>Open your shop</Text>
      <Text style={typography.body}>Tell buyers what you sell. A logo is optional.</Text>
      <ShopLogoField disabled={busy} onPress={() => void chooseLogo()} uri={logoUri} />
      <TextField
        autoCapitalize="words"
        error={nameError ?? undefined}
        helper={`Use ${limits.shopNameMin} to ${limits.shopNameMax} characters.`}
        label="Shop name"
        onChangeText={setShopName}
        value={shopName}
      />
      <TextField
        error={descriptionError ?? undefined}
        helper={`Optional. Up to ${limits.shopDescriptionMax} characters.`}
        label="Description"
        multiline
        onChangeText={setDescription}
        value={description}
      />
      {error ? <InlineError message={error} /> : null}
      <Button label="Submit application" loading={busy} onPress={() => void submit()} />
    </Screen>
  );
}
