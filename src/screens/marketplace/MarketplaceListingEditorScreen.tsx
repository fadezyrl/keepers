import React, {useCallback, useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {
  BackHeader,
  Button,
  ImagePickerSheet,
  Input,
  LoadingState,
  Screen,
} from '../../components';
import {showAlert} from '../../alerts';
import type {ApiError} from '../../api/client';
import {
  MarketplaceCategory,
  communityAssetUrl,
  createMarketplaceListingRequest,
  getMarketplaceListingRequest,
  listMarketplaceCategoriesRequest,
  updateMarketplaceListingRequest,
} from '../../api/communityApi';
import {uploadMediaRequest} from '../../api/keepersApi';
import {RootStackParamList} from '../../navigation/types';
import {colors, spacing, surfaces, typography, useThemeColors} from '../../theme';
import {prepareMediaForUpload} from '../../utils/mediaCompress';

type Props = NativeStackScreenProps<RootStackParamList, 'MarketplaceListingEditor'>;

export function MarketplaceListingEditorScreen({navigation, route}: Props) {
  const theme = useThemeColors();
  const listingId = route.params?.listingId;
  const isEdit = Boolean(listingId);

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [categories, setCategories] = useState<MarketplaceCategory[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [listingType, setListingType] = useState<'product' | 'service'>('product');
  const [priceAed, setPriceAed] = useState('');
  const [inventory, setInventory] = useState('1');
  const [images, setImages] = useState<string[]>([]);
  const [status, setStatus] = useState('draft');

  const hydrate = useCallback(async () => {
    try {
      const cats = await listMarketplaceCategoriesRequest();
      setCategories(cats.items);
      if (!listingId) return;
      setLoading(true);
      const listing = await getMarketplaceListingRequest(listingId);
      setTitle(listing.title);
      setDescription(listing.description || '');
      setCategoryId(listing.categoryId || null);
      setListingType(listing.listingType === 'service' ? 'service' : 'product');
      setPriceAed((listing.priceCents / 100).toFixed(2));
      setInventory(String(listing.inventory ?? 1));
      setImages((listing.images || []).map(String));
      setStatus(listing.status);
    } catch (err) {
      const apiErr = err as ApiError;
      showAlert({
        type: 'error',
        title: 'Could not load listing',
        message: apiErr?.message || 'Try again',
      });
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  }, [listingId, navigation]);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  const onPickImage = async (file: {
    uri: string;
    name: string;
    type: string;
    fileSize?: number;
  }) => {
    if (images.length >= 12) {
      showAlert({
        type: 'warning',
        title: 'Image limit',
        message: 'Up to 12 images per listing.',
      });
      return;
    }
    setUploading(true);
    setPickerOpen(false);
    try {
      const prepared = await prepareMediaForUpload(file);
      const uploaded = await uploadMediaRequest(prepared, 'gallery');
      setImages(prev => [...prev, uploaded.publicUrl]);
    } catch (err) {
      const apiErr = err as ApiError;
      showAlert({
        type: 'error',
        title: 'Upload failed',
        message: apiErr?.message || 'Try again',
      });
    } finally {
      setUploading(false);
    }
  };

  const parsePriceCents = () => {
    const major = Number(priceAed);
    if (!Number.isFinite(major) || major < 0) return null;
    return Math.round(major * 100);
  };

  const save = async (submitForReview: boolean) => {
    const trimmed = title.trim();
    if (!trimmed) {
      showAlert({
        type: 'warning',
        title: 'Title required',
        message: 'Enter a listing title.',
      });
      return;
    }
    const priceCents = parsePriceCents();
    if (priceCents == null) {
      showAlert({
        type: 'warning',
        title: 'Invalid price',
        message: 'Enter a valid price in AED (0 or more).',
      });
      return;
    }
    const inv = Math.max(0, Number(inventory) || 0);
    setSaving(true);
    try {
      if (isEdit && listingId) {
        const updated = await updateMarketplaceListingRequest(listingId, {
          title: trimmed,
          description: description.trim() || null,
          categoryId,
          listingType,
          priceCents,
          currency: 'AED',
          inventory: inv,
          images,
          status: submitForReview ? 'pending_review' : 'draft',
          submitForReview,
        });
        setStatus(updated.status);
        showAlert({
          type: 'success',
          title: submitForReview ? 'Submitted for review' : 'Draft saved',
          message: submitForReview
            ? 'Admin will moderate before publication.'
            : 'Your listing draft was updated.',
        });
      } else {
        const created = await createMarketplaceListingRequest({
          title: trimmed,
          description: description.trim() || undefined,
          categoryId,
          listingType,
          priceCents,
          currency: 'AED',
          inventory: inv,
          images,
          status: submitForReview ? 'pending_review' : 'draft',
        });
        showAlert({
          type: 'success',
          title: submitForReview ? 'Submitted for review' : 'Draft created',
          message: 'Use My listings to manage this offer.',
        });
        navigation.replace('MarketplaceListingEditor', {listingId: created.id});
      }
    } catch (err) {
      const apiErr = err as ApiError;
      showAlert({
        type: 'error',
        title: 'Could not save',
        message: apiErr?.message || 'Try again',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Screen>
        <BackHeader title={isEdit ? 'Edit listing' : 'New listing'} />
        <LoadingState />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <BackHeader title={isEdit ? 'Edit listing' : 'New listing'} />
      <View style={styles.body}>
        <Text style={[styles.hint, {color: theme.textMuted}]}>
          Listings stay draft until you submit for Admin moderation. Do not invent
          stock or prices you cannot fulfill.
        </Text>
        {isEdit ? (
          <Text style={[styles.status, {color: colors.orange}]}>
            Status: {status.replace('_', ' ')}
          </Text>
        ) : null}

        <Input label="Title" required value={title} onChangeText={setTitle} />
        <Input
          label="Description"
          value={description}
          onChangeText={setDescription}
          multiline
          style={styles.textArea}
        />
        <Input
          label="Price (AED)"
          required
          value={priceAed}
          onChangeText={setPriceAed}
          keyboardType="decimal-pad"
          placeholder="0.00"
        />
        <Input
          label="Available quantity"
          value={inventory}
          onChangeText={setInventory}
          keyboardType="number-pad"
        />

        <Text style={[styles.section, {color: theme.text}]}>Type</Text>
        <View style={styles.row}>
          {(['product', 'service'] as const).map(type => (
            <Pressable
              key={type}
              onPress={() => setListingType(type)}
              style={[
                styles.chip,
                {borderColor: listingType === type ? colors.orange : theme.border},
              ]}>
              <Text style={{color: theme.text, textTransform: 'capitalize'}}>
                {type}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={[styles.section, {color: theme.text}]}>Category</Text>
        <View style={styles.row}>
          <Pressable
            onPress={() => setCategoryId(null)}
            style={[
              styles.chip,
              {borderColor: !categoryId ? colors.orange : theme.border},
            ]}>
            <Text style={{color: theme.text}}>None</Text>
          </Pressable>
          {categories.map(c => (
            <Pressable
              key={c.id}
              onPress={() => setCategoryId(c.id)}
              style={[
                styles.chip,
                {borderColor: categoryId === c.id ? colors.orange : theme.border},
              ]}>
              <Text style={{color: theme.text}}>{c.name}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.mediaHeader}>
          <Text style={[styles.section, {color: theme.text}]}>
            Images ({images.length}/12)
          </Text>
          <Button
            label="Add photo"
            variant="secondary"
            disabled={uploading || images.length >= 12}
            onPress={() => setPickerOpen(true)}
          />
        </View>
        {uploading ? <ActivityIndicator color={colors.orange} /> : null}
        <View style={styles.images}>
          {images.map(uri => (
            <View key={uri} style={[surfaces.media, styles.imageWrap]}>
              <Image source={{uri: communityAssetUrl(uri)}} style={styles.image} />
              <Pressable
                onPress={() => setImages(prev => prev.filter(u => u !== uri))}
                style={styles.remove}>
                <Text style={{color: colors.orange}}>Remove</Text>
              </Pressable>
            </View>
          ))}
        </View>

        <Button
          label={saving ? 'Saving…' : 'Save draft'}
          variant="secondary"
          loading={saving}
          disabled={saving || uploading}
          onPress={() => {
            void save(false);
          }}
        />
        <Button
          label={saving ? 'Submitting…' : 'Submit for review'}
          loading={saving}
          disabled={saving || uploading}
          onPress={() => {
            void save(true);
          }}
        />
      </View>

      <ImagePickerSheet
        visible={pickerOpen}
        title="Listing photo"
        mediaType="photo"
        uploading={uploading}
        onClose={() => setPickerOpen(false)}
        onSelect={file => {
          void onPickImage(file);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm},
  hint: {...typography.caption},
  status: {...typography.caption, textTransform: 'capitalize'},
  textArea: {minHeight: 100, textAlignVertical: 'top'},
  section: {...typography.title, fontSize: 15, marginTop: spacing.sm},
  row: {flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm},
  chip: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 999,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  mediaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  images: {flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm},
  imageWrap: {width: 100, padding: spacing.xs},
  image: {width: '100%', height: 80, borderRadius: 6},
  remove: {marginTop: 4, alignItems: 'center'},
});
