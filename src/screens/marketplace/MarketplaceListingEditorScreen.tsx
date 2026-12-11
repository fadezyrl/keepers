import React, {useCallback, useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Switch,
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
import {showAlert, showConfirm} from '../../alerts';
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
import {MarketplaceSegmentBar} from './MarketplaceSegmentBar';
import {marketplaceStatusLabel} from './marketplaceFormat';

type Props = NativeStackScreenProps<RootStackParamList, 'MarketplaceListingEditor'>;

export function MarketplaceListingEditorScreen({navigation, route}: Props) {
  const theme = useThemeColors();
  const listingId = route.params?.listingId;
  const isEdit = Boolean(listingId);

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [categories, setCategories] = useState<MarketplaceCategory[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [listingType, setListingType] = useState<'product' | 'service'>('product');
  const [condition, setCondition] = useState<'new' | 'used'>('used');
  const [locationText, setLocationText] = useState('');
  const [priceAed, setPriceAed] = useState('');
  const [inventory, setInventory] = useState('1');
  const [images, setImages] = useState<string[]>([]);
  const [status, setStatus] = useState('draft');
  const [showContactPhone, setShowContactPhone] = useState(false);
  const [contactPhone, setContactPhone] = useState('');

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
      setCondition(listing.condition === 'new' ? 'new' : 'used');
      setLocationText(listing.locationText || '');
      setPriceAed((listing.priceCents / 100).toFixed(2));
      setInventory(String(listing.inventory ?? 1));
      setImages((listing.images || []).map(String));
      setStatus(listing.status);
      setShowContactPhone(Boolean(listing.showContactPhone));
      setContactPhone(listing.contactPhone || '');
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
    setUploadProgress(0);
    setPickerOpen(false);
    try {
      const prepared = await prepareMediaForUpload(file);
      const uploaded = await uploadMediaRequest(
        prepared,
        'gallery',
        progress => {
          setUploadProgress(progress.percent);
        },
      );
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
      setUploadProgress(null);
    }
  };

  const parsePriceCents = () => {
    const major = Number(priceAed);
    if (!Number.isFinite(major) || major < 0) return null;
    return Math.round(major * 100);
  };

  const buildPayload = (submitForReview: boolean) => {
    const trimmed = title.trim();
    const priceCents = parsePriceCents();
    const inv = Math.max(0, Number(inventory) || 0);
    return {
      trimmed,
      priceCents,
      body: {
        title: trimmed,
        description: description.trim() || null,
        categoryId,
        listingType,
        priceCents: priceCents ?? 0,
        currency: 'AED' as const,
        inventory: inv,
        images,
        condition,
        locationText: locationText.trim() || null,
        showContactPhone,
        contactPhone: showContactPhone
          ? contactPhone.trim() || null
          : null,
        status: (submitForReview ? 'pending_review' : 'draft') as
          | 'draft'
          | 'pending_review',
        submitForReview,
      },
    };
  };

  const save = async (submitForReview: boolean) => {
    const {trimmed, priceCents, body} = buildPayload(submitForReview);
    if (!trimmed) {
      showAlert({
        type: 'warning',
        title: 'Title required',
        message: 'Enter a listing title.',
      });
      return;
    }
    if (priceCents == null) {
      showAlert({
        type: 'warning',
        title: 'Invalid price',
        message: 'Enter a valid price in AED (0 or more).',
      });
      return;
    }
    if (!categoryId) {
      showAlert({
        type: 'warning',
        title: 'Category required',
        message: 'Select a category for your listing.',
      });
      return;
    }
    if (images.length === 0 && submitForReview) {
      showAlert({
        type: 'warning',
        title: 'Photo required',
        message: 'Add at least one product photo before submitting.',
      });
      return;
    }
    if (showContactPhone && !contactPhone.trim()) {
      showAlert({
        type: 'warning',
        title: 'Phone required',
        message:
          'Enter the contact number you want buyers to call, or turn off phone sharing.',
      });
      return;
    }

    setSaving(true);
    try {
      if (isEdit && listingId) {
        const updated = await updateMarketplaceListingRequest(listingId, body);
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
          ...body,
          description: body.description || undefined,
        });
        showAlert({
          type: 'success',
          title: submitForReview ? 'Submitted for review' : 'Draft created',
          message: 'Use My Listings to manage this offer.',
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

  const setLifecycleStatus = async (next: 'archived' | 'sold' | 'draft') => {
    if (!listingId) return;
    const ok = await showConfirm({
      title:
        next === 'sold'
          ? 'Mark as sold?'
          : next === 'archived'
            ? 'Deactivate listing?'
            : 'Move back to draft?',
      message:
        next === 'sold'
          ? 'Buyers will no longer see this listing as available.'
          : next === 'archived'
            ? 'The listing will be hidden from the marketplace.'
            : 'You can edit and resubmit for review later.',
      confirmText: 'Confirm',
    });
    if (!ok) return;
    setSaving(true);
    try {
      const updated = await updateMarketplaceListingRequest(listingId, {
        status: next,
      });
      setStatus(updated.status);
      showAlert({
        type: 'success',
        title: 'Listing updated',
        message: `Status is now ${marketplaceStatusLabel(updated.status)}.`,
      });
    } catch (err) {
      const apiErr = err as ApiError;
      showAlert({
        type: 'error',
        title: 'Could not update',
        message: apiErr?.message || 'Try again',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Screen>
        <BackHeader title={isEdit ? 'Edit listing' : 'Sell'} />
        <LoadingState />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <BackHeader title={isEdit ? 'Edit listing' : 'Sell'} />
      <View style={styles.segmentPad}>
        <MarketplaceSegmentBar
          active="sell"
          onChange={next => {
            if (next === 'buy') navigation.navigate('MarketplaceHome');
            if (next === 'mine') navigation.navigate('MarketplaceSellerListings');
          }}
        />
      </View>
      <View style={styles.body}>
        <Text style={[styles.hint, {color: theme.textMuted}]}>
          Listings stay draft until you submit for Admin moderation. Photos and
          accurate details help buyers trust your offer.
        </Text>
        {isEdit ? (
          <Text style={[styles.status, {color: colors.orange}]}>
            Status: {marketplaceStatusLabel(status)}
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
          label="Location"
          value={locationText}
          onChangeText={setLocationText}
          placeholder="e.g. Dubai, UAE"
        />
        <Input
          label="Available quantity"
          value={inventory}
          onChangeText={setInventory}
          keyboardType="number-pad"
        />

        <Text style={[styles.section, {color: theme.text}]}>Condition</Text>
        <View style={styles.row}>
          {(['new', 'used'] as const).map(value => (
            <Pressable
              key={value}
              onPress={() => setCondition(value)}
              style={[
                styles.chip,
                {
                  borderColor:
                    condition === value ? colors.orange : theme.border,
                  backgroundColor:
                    condition === value
                      ? 'rgba(255,107,0,0.15)'
                      : 'transparent',
                },
              ]}>
              <Text style={{color: theme.text}}>
                {value === 'new' ? 'New' : 'Used'}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={[styles.section, {color: theme.text}]}>Type</Text>
        <View style={styles.row}>
          {(['product', 'service'] as const).map(type => (
            <Pressable
              key={type}
              onPress={() => setListingType(type)}
              style={[
                styles.chip,
                {
                  borderColor:
                    listingType === type ? colors.orange : theme.border,
                },
              ]}>
              <Text style={{color: theme.text, textTransform: 'capitalize'}}>
                {type}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={[styles.section, {color: theme.text}]}>Category</Text>
        <View style={styles.row}>
          {categories.map(c => (
            <Pressable
              key={c.id}
              onPress={() => setCategoryId(c.id)}
              style={[
                styles.chip,
                {
                  borderColor:
                    categoryId === c.id ? colors.orange : theme.border,
                  backgroundColor:
                    categoryId === c.id
                      ? 'rgba(255,107,0,0.15)'
                      : 'transparent',
                },
              ]}>
              <Text style={{color: theme.text}}>{c.name}</Text>
            </Pressable>
          ))}
        </View>

        <View
          style={[
            styles.privacyRow,
            {borderColor: theme.border, backgroundColor: theme.surface},
          ]}>
          <View style={{flex: 1}}>
            <Text style={[styles.section, {color: theme.text, marginTop: 0}]}>
              Show contact number
            </Text>
            <Text style={{color: theme.textMuted, fontSize: 12}}>
              Buyers can call only if you enable this. Off by default.
            </Text>
          </View>
          <Switch
            value={showContactPhone}
            onValueChange={setShowContactPhone}
            trackColor={{false: theme.border, true: colors.orange}}
            thumbColor={theme.bg}
          />
        </View>
        {showContactPhone ? (
          <Input
            label="Marketplace contact phone"
            value={contactPhone}
            onChangeText={setContactPhone}
            keyboardType="phone-pad"
            placeholder="+971..."
          />
        ) : null}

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
        {uploading ? (
          <View style={styles.uploadProgress}>
            <ActivityIndicator color={colors.orange} />
            <Text style={{color: theme.textMuted}}>
              Uploading
              {uploadProgress != null ? ` ${Math.round(uploadProgress)}%` : '…'}
            </Text>
          </View>
        ) : null}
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

        {isEdit && (status === 'published' || status === 'pending_review') ? (
          <View style={styles.lifecycle}>
            <Button
              label="Mark as sold"
              variant="secondary"
              disabled={saving}
              onPress={() => {
                void setLifecycleStatus('sold');
              }}
            />
            <Button
              label="Deactivate"
              variant="ghost"
              disabled={saving}
              onPress={() => {
                void setLifecycleStatus('archived');
              }}
            />
          </View>
        ) : null}
        {isEdit && (status === 'archived' || status === 'sold' || status === 'rejected') ? (
          <Button
            label="Restore as draft"
            variant="secondary"
            disabled={saving}
            onPress={() => {
              void setLifecycleStatus('draft');
            }}
          />
        ) : null}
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
  segmentPad: {paddingHorizontal: spacing.md, marginBottom: spacing.sm},
  body: {padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.sm},
  hint: {...typography.caption},
  status: {...typography.caption, fontWeight: '700'},
  textArea: {minHeight: 100, textAlignVertical: 'top'},
  section: {...typography.title, fontSize: 15, marginTop: spacing.sm},
  row: {flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm},
  chip: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    padding: spacing.md,
    marginTop: spacing.sm,
  },
  mediaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  uploadProgress: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  images: {flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm},
  imageWrap: {width: 100, padding: spacing.xs},
  image: {width: '100%', height: 80, borderRadius: 6},
  remove: {marginTop: 4, alignItems: 'center'},
  lifecycle: {gap: spacing.sm, marginTop: spacing.sm},
});
