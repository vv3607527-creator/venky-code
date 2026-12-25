import { router } from 'expo-router';
import { memo, useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { connect } from '../../../connect/client.ts';
import { useDevices, useStatus, type DeviceRow } from '../../../store/index.ts';
import { useBackdrop } from '../../../ui/Backdrop.tsx';
import { READABLE_MAX_WIDTH } from '../../../ui/layout.ts';
import { useDetailLeftInset } from '../../../ui/split.tsx';

const Row = memo(function Row({ device }: { device: DeviceRow }) {
  const colors = useBackdrop();
  const open = device.host;
  const { connected } = useStatus();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const pair = async () => {
    if (busy || code.length !== 6) return;
    setBusy(true);
    setNotice('');
    try {
      await connect.pairComputer(device.id, code);
      setNotice('Paired. Open Inbox to see tasks.');
    } catch (e) {
      setNotice(e instanceof Error ? e.message : 'Pairing failed.');
    } finally {
      setCode('');
      setBusy(false);
    }
  };
  return (
    <View>
    <Pressable disabled={!open} onPress={() => router.navigate('/inbox')}
      style={({ pressed }) => [styles.row, { backgroundColor: colors.card, opacity: pressed ? 0.7 : 1 }]} accessibilityRole={open ? 'button' : undefined}>
      <View style={[styles.dot, { backgroundColor: device.online ? colors.green : colors.tertiary }]} accessibilityLabel={device.online ? 'Online' : 'Offline'} />
      <View style={styles.main}>
        <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>{device.name}</Text>
        <Text style={[styles.detail, { color: colors.secondary }]}>{device.platform}{device.online ? ' · online' : ' · offline'}</Text>
        {!device.host && <Text style={[styles.detail, { color: colors.orange }]}>Remote control is off on this computer. Turn on Allow remote control in Settings → Remote access.</Text>}
      </View>
    </Pressable>
    {connected && open && device.online && <View>
      <View style={styles.row}>
        <TextInput style={[styles.main, styles.name, { color: colors.text }]}
          value={code} onChangeText={text => setCode(text.replace(/\D/g, '').slice(0, 6))}
          keyboardType="number-pad" autoComplete="off" editable={!busy} secureTextEntry
          accessibilityLabel={`Pairing code for ${device.name}`} placeholder="6-digit pairing code" placeholderTextColor={colors.secondary} />
        <Pressable accessibilityRole="button" disabled={busy || code.length !== 6} onPress={pair} hitSlop={10}>
          <Text style={[styles.name, { color: code.length === 6 ? colors.text : colors.secondary }]}>{busy ? 'Pairing…' : 'Pair'}</Text>
        </Pressable>
      </View>
      {!!notice && <Text accessibilityLiveRegion="polite" style={{ color: colors.secondary }}>{notice}</Text>}
    </View>}
    </View>
  );
});

export default function Computers() {
  const colors = useBackdrop();
  const all = useDevices();
  const { connected } = useStatus();
  const insets = useSafeAreaInsets();
  const leftInset = useDetailLeftInset();
  const devices = all.filter(d => !d.current);
  const refresh = useCallback(() => { connect.refreshDevices().catch(() => undefined); }, []);
  return (
    <FlatList
      style={{ backgroundColor: colors.grouped }}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={[styles.list, { paddingLeft: 16 + leftInset, paddingRight: 16 + insets.right, paddingBottom: Math.max(insets.bottom, 16) + 8 }]}
      keyboardShouldPersistTaps="handled"
      data={devices}
      keyExtractor={d => d.id}
      renderItem={({ item }) => <Row device={item} />}
      onRefresh={refresh}
      refreshing={false}
      ItemSeparatorComponent={() => <View style={styles.gap} />}
      ListEmptyComponent={<Text style={[styles.empty, { color: colors.secondary }]}>{connected ? 'No other devices on this account yet. Sign in to VENKY Code Connect on your computer.' : 'Connecting…'}</Text>}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, width: '100%', maxWidth: READABLE_MAX_WIDTH, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 16, padding: 14 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  main: { flex: 1, gap: 2 },
  name: { fontSize: 17, fontWeight: '600' },
  detail: { fontSize: 13 },
  gap: { height: 10 },
  empty: { fontSize: 15, textAlign: 'center', marginTop: 40 },
});
