import React, {useState} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {RouteProp, useNavigation, useRoute} from '@react-navigation/native';
import {BackHeader, Button, Input, Screen} from '../../components';
import {showAlert} from '../../alerts';
import {submitScoutingReportRequest} from '../../api/adventureApi';
import {requestForegroundLocationPermission} from '../../adventure/locationPermissions';
import {RootStackParamList} from '../../navigation/types';
import {spacing, useThemeColors} from '../../theme';

type R = RouteProp<RootStackParamList, 'ScoutSubmit'>;

export function ScoutSubmitScreen() {
  const {params} = useRoute<R>();
  const navigation = useNavigation();
  const theme = useThemeColors();
  const [title, setTitle] = useState('');
  const [observationType, setObservationType] = useState('condition');
  const [terrainNotes, setTerrainNotes] = useState('');
  const [obstacleNotes, setObstacleNotes] = useState('');
  const [conditionNotes, setConditionNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async () => {
    if (!title.trim()) {
      showAlert({type: 'warning', title: 'Title required', message: 'Add a short title.'});
      return;
    }
    setBusy(true);
    try {
      let latitude: number | undefined;
      let longitude: number | undefined;
      const perm = await requestForegroundLocationPermission();
      if (perm === 'granted') {
        try {
          // eslint-disable-next-line @typescript-eslint/no-var-requires
          const Geolocation = require('@react-native-community/geolocation').default;
          const pos = await new Promise<any>((resolve, reject) => {
            Geolocation.getCurrentPosition(resolve, reject, {
              enableHighAccuracy: true,
              timeout: 12000,
            });
          });
          latitude = pos.coords.latitude;
          longitude = pos.coords.longitude;
        } catch {
          // optional location
        }
      }
      await submitScoutingReportRequest({
        title: title.trim(),
        observationType,
        terrainNotes: terrainNotes || undefined,
        obstacleNotes: obstacleNotes || undefined,
        conditionNotes: conditionNotes || undefined,
        adventureRouteId: params?.routeId,
        tripId: params?.tripId,
        latitude,
        longitude,
      });
      showAlert({
        type: 'success',
        title: 'Submitted',
        message:
          'Report is unverified until Admin review. It will not appear as a verified safety fact.',
      });
      navigation.goBack();
    } catch (e) {
      showAlert({
        type: 'error',
        title: 'Submit failed',
        message: e instanceof Error ? e.message : 'Try again',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <BackHeader title="Route Scouting" />
      <View style={styles.body}>
        <Text style={{color: theme.textMuted, marginBottom: spacing.md}}>
          Authorized Rangers can submit observations. Unverified reports are never shown as
          official safety facts.
        </Text>
        <Input label="Title" value={title} onChangeText={setTitle} />
        <Input
          label="Type (condition/obstacle/terrain/hazard/…)"
          value={observationType}
          onChangeText={setObservationType}
        />
        <Input
          label="Condition notes"
          value={conditionNotes}
          onChangeText={setConditionNotes}
          multiline
        />
        <Input
          label="Terrain notes"
          value={terrainNotes}
          onChangeText={setTerrainNotes}
          multiline
        />
        <Input
          label="Obstacle notes"
          value={obstacleNotes}
          onChangeText={setObstacleNotes}
          multiline
        />
        <Button label="Submit for review" onPress={onSubmit} loading={busy} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {padding: spacing.md, gap: spacing.sm},
});
