// The split-view empty right pane (split.tsx): "What should we work on?" with project and
// computer pickers, and a composer whose send starts the task (useNewTask) and opens it.
import { router, Stack } from 'expo-router';
import { frame } from '@expo/ui/swift-ui/modifiers';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Round, SIZE } from './Composer.tsx';
import { Glass } from './Glass.tsx';
import { ProjectTile } from './ProjectTile.tsx';
import { HarnessLogo, harnessName } from './harness.tsx';
import { Icon } from './Icon.tsx';
import { READABLE_MAX_WIDTH } from './layout.ts';
import { Menu, TextMenu, ViewMenu, type MenuItem } from './Menu.tsx';
import { interactiveGlass, nativeGlass } from './NativeGlass.tsx';
import { toggleSidebar, useDetailLeftInset, useSidebar } from './split.tsx';
import { MODES } from './status.tsx';
import { useBackdrop } from './Backdrop.tsx';
import { useColors } from './theme.ts';
import { useNewTask } from './useNewTask.ts';

export function NewThread() {
  const colors = useColors();
  const backdrop = useBackdrop();
  const insets = useSafeAreaInsets();
  const leftInset = useDetailLeftInset();
  const form = useNewTask();
  const { hosts, deviceId, projects, projectId, provider, options, model, effort, efforts, mode, worktree, starting, pick } = form;
  const [prompt, setPrompt] = useState('');
  const host = hosts.find(h => h.id === deviceId);
  const project = projects.find(p => p.id === projectId);
  const collapsed = useSidebar(s => s.collapsed);

  const send = async () => {
    if (!form.canStart(prompt)) return;
    try {
      const session = await form.start(prompt);
      setPrompt('');
      form.setStarting(false);
      router.push({ pathname: '/task/[device]/[session]', params: { device: deviceId, session } });
    } catch (e) {
      Alert.alert('Could not start the task', (e as Error).message);
    }
  };

  // Projectless chats live in their own "Chat" projects; they aren't something to pick here.
  const chats = new Set(form.list?.tasks.filter(t => t.chat).map(t => t.projectId));
  const projectItems: MenuItem[] = projects.filter(p => !chats.has(p.id)).map(p => ({ label: p.name, ios: 'folder', android: 'folder', checked: p.id === projectId, onPress: () => pick({ projectId: p.id }) }));
  const computerItems: MenuItem[] = hosts.map(h => ({ label: h.name, ios: 'desktopcomputer', android: 'computer', checked: h.id === deviceId, onPress: () => form.pickDevice(h.id) }));
  const optionItems: MenuItem[] = [
    { label: 'New worktree', ios: 'arrow.triangle.branch', android: 'call_split', checked: worktree, onPress: () => form.setWorktree(w => !w) },
    ...MODES.map(m => ({ label: m.label, section: 'Permissions', checked: m.id === mode, onPress: () => pick({ mode: m.id }) })),
    ...efforts.map(e => ({ label: e.label, section: 'Effort', checked: e.value === effort, onPress: () => pick({ effort: e.value }) })),
  ];
  const harnessItems: MenuItem[] = [
    ...options.harnesses.map(h => ({ label: h.label, section: 'Harness', checked: h.value === provider, onPress: () => form.pickProvider(h.value) })),
    ...[{ value: 'default', label: 'Default' }, ...options.models.filter(m => m.value !== 'default')]
      .map(m => ({ label: m.label, section: 'Model', checked: m.value === model, onPress: () => form.pickModel(m.value) })),
  ];
  const ready = form.canStart(prompt);
  const toggleLabel = collapsed ? 'Show sidebar' : 'Hide sidebar';

  return (
    <KeyboardAvoidingView behavior="padding" style={[styles.pane, { paddingLeft: leftInset, paddingRight: insets.right, backgroundColor: backdrop.background }]}>
      <Stack.Screen options={{
        title: 'New thread',
        headerLeft: Platform.OS === 'ios' ? undefined : () => (
          <Pressable onPress={toggleSidebar} accessibilityRole="button" accessibilityLabel={toggleLabel} hitSlop={4} style={({ pressed }) => [styles.headerIcon, pressed && styles.pressed]}>
            <Icon ios="sidebar.left" android="view_sidebar" size={20} color={colors.text} />
          </Pressable>
        ),
      }} />
      {/* Native items, so iOS puts them in the rail; only split-view layouts show this pane. */}
      {Platform.OS === 'ios' && (
        <Stack.Toolbar placement="left">
          <Stack.Toolbar.Button icon="sidebar.left" accessibilityLabel={toggleLabel} onPress={toggleSidebar} />
        </Stack.Toolbar>
      )}
      <View style={styles.center}>
        <Text style={[styles.title, { color: colors.text }]}>What should we work on?</Text>
        {hosts.length ? (
          <View style={styles.pickers}>
            {project ? (
              <View style={styles.project}>
                <ProjectTile deviceId={deviceId} projectId={project.id} name={project.name} size={20} />
                <TextMenu text={project.name} label="Project" items={projectItems} color={colors.secondary} />
              </View>
            ) : <TextMenu ios="folder" android="folder" text="Pick a project" label="Project" items={projectItems} color={colors.secondary} />}
            <TextMenu ios="desktopcomputer" android="computer" text={`on ${host?.name ?? ''}`} label="Computer" items={computerItems} color={colors.secondary} />
          </View>
        ) : <Text style={[styles.note, { color: colors.secondary }]}>No computer with remote access is online.</Text>}
      </View>
      <View style={[styles.dock, { marginBottom: Math.max(insets.bottom, 10) }]}>
        <Glass style={styles.bar}>
          <TextInput value={prompt} onChangeText={setPrompt} placeholder={starting ? 'Starting on the computer…' : 'Ask the agent…'} placeholderTextColor={colors.tertiary as string}
            multiline editable={!starting} style={[styles.input, { color: colors.text }]} accessibilityLabel="Message" />
          <View style={styles.row}>
            <Menu ios="plus" android="add" color={colors.text} label="More options" items={optionItems}
              modifiers={nativeGlass ? [frame({ width: SIZE, height: SIZE }), interactiveGlass('circle')] : undefined}>
              {icon => (nativeGlass ? icon : <View style={[styles.round, { backgroundColor: colors.fill }]}>{icon}</View>)}
            </Menu>
            <View style={styles.spacer} />
            {!!provider && (
              <ViewMenu label={`${harnessName(provider)} model`} items={harnessItems}>
                <View style={styles.harness}>
                  <HarnessLogo id={provider} size={18} />
                  <Icon ios="chevron.down" android="expand_more" size={11} color={colors.secondary} />
                </View>
              </ViewMenu>
            )}
            <Round label="Send" ios="arrow.up" android="arrow_upward" onPress={send} disabled={!ready}
              bg={ready ? colors.tint : colors.fill} fg={ready ? colors.onTint : colors.tertiary} />
          </View>
        </Glass>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  pane: { flex: 1 },
  headerIcon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.6 },
  center: { flex: 1, width: '100%', maxWidth: READABLE_MAX_WIDTH, alignSelf: 'center', alignItems: 'center', justifyContent: 'center', gap: 18, paddingHorizontal: 24 },
  title: { fontSize: 30, fontWeight: '700', letterSpacing: -0.5, textAlign: 'center' },
  project: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pickers: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 24 },
  note: { fontSize: 15, textAlign: 'center' },
  dock: { paddingHorizontal: 12, alignItems: 'center' },
  bar: { width: '100%', maxWidth: READABLE_MAX_WIDTH, borderRadius: 26, padding: 8, gap: 4, borderCurve: 'continuous' },
  input: { fontSize: 16, maxHeight: 140, minHeight: SIZE, paddingTop: 6, paddingBottom: 6, paddingHorizontal: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  spacer: { flex: 1 },
  harness: { flexDirection: 'row', alignItems: 'center', gap: 4, height: SIZE, paddingHorizontal: 6 },
  round: { width: SIZE, height: SIZE, borderRadius: SIZE / 2, alignItems: 'center', justifyContent: 'center' },
});
