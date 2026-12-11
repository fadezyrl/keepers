/**
 * Map provider abstraction for P3 Explorer / GPS / Convoy.
 * Uses react-native-maps when linked. Native Google Maps API keys must be
 * configured in Android/iOS — never embed secrets in JS.
 */
import React from 'react';
import {Platform, StyleSheet, Text, View, ViewStyle} from 'react-native';
import {colors} from '../theme/colors';

export type LatLng = {latitude: number; longitude: number};

export type MapMarkerData = {
  id: string;
  coordinate: LatLng;
  title?: string;
  description?: string;
  pinColor?: string;
};

export type MapPolylineData = {
  id: string;
  coordinates: LatLng[];
  strokeColor?: string;
  strokeWidth?: number;
};

type AdventureMapProps = {
  style?: ViewStyle;
  initialCenter?: LatLng;
  markers?: MapMarkerData[];
  polylines?: MapPolylineData[];
  onMarkerPress?: (id: string) => void;
  showsUserLocation?: boolean;
};

let Maps: any = null;
try {
  // Optional native module — app must still work if maps fail to link.
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  Maps = require('react-native-maps');
} catch {
  Maps = null;
}

export function isMapSdkAvailable(): boolean {
  return !!Maps?.default;
}

export function getMapProviderConfig() {
  return {
    sdk: 'react-native-maps',
    androidProvider: 'google',
    iosProvider: 'google',
    keysConfiguredVia: 'native (AndroidManifest / AppDelegate) — not JS',
    offlineTilesSupported: false,
    offlineTilesReason:
      'Google Maps / typical ToS disallow redistributing map tiles. Offline packs use route GeoJSON only.',
  };
}

const UAE_CENTER: LatLng = {latitude: 24.4539, longitude: 54.3773};

export function AdventureMap({
  style,
  initialCenter = UAE_CENTER,
  markers = [],
  polylines = [],
  onMarkerPress,
  showsUserLocation = false,
}: AdventureMapProps): React.ReactElement {
  if (!Maps?.default) {
    return (
      <View style={[styles.fallback, style]}>
        <Text style={styles.fallbackTitle}>Map preview unavailable</Text>
        <Text style={styles.fallbackBody}>
          Install/link react-native-maps and configure the native Maps API key.
          Route list data still loads from the server.
        </Text>
        {markers.length ? (
          <Text style={styles.fallbackMeta}>
            {markers.length} marker{markers.length === 1 ? '' : 's'} ready
          </Text>
        ) : null}
      </View>
    );
  }

  const MapView = Maps.default;
  const {Marker, Polyline, PROVIDER_GOOGLE} = Maps;

  return (
    <MapView
      style={[styles.map, style]}
      provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
      initialRegion={{
        ...initialCenter,
        latitudeDelta: 0.35,
        longitudeDelta: 0.35,
      }}
      showsUserLocation={showsUserLocation}
      showsMyLocationButton={showsUserLocation}
      toolbarEnabled={false}>
      {polylines.map(line =>
        line.coordinates.length >= 2 ? (
          <Polyline
            key={line.id}
            coordinates={line.coordinates}
            strokeColor={line.strokeColor || colors.orange}
            strokeWidth={line.strokeWidth || 4}
          />
        ) : null,
      )}
      {markers.map(m => (
        <Marker
          key={m.id}
          coordinate={m.coordinate}
          title={m.title}
          description={m.description}
          pinColor={m.pinColor || colors.orange}
          onPress={() => onMarkerPress?.(m.id)}
        />
      ))}
    </MapView>
  );
}

const styles = StyleSheet.create({
  map: {flex: 1, minHeight: 220},
  fallback: {
    flex: 1,
    minHeight: 220,
    backgroundColor: colors.charcoal,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: 16,
    justifyContent: 'center',
  },
  fallbackTitle: {
    color: colors.ivory,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
  },
  fallbackBody: {color: colors.greige, fontSize: 13, lineHeight: 18},
  fallbackMeta: {color: colors.orange, marginTop: 12, fontSize: 12},
});
