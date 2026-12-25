/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  detailLeftInset,
  readablePaddingX,
  shouldUseSplit,
  sidebarWidthFor,
  SIDEBAR_MAX_WIDTH,
  SIDEBAR_MIN_WIDTH,
} from '../src/ui/layout.ts';

test('shouldUseSplit keeps iPhone Duo rail behavior and rejects narrow or rail-less phones', () => {
  assert.equal(shouldUseSplit({ os: 'ios', isPad: false, verticalBarEdge: 'left', width: 700 }), true);
  assert.equal(shouldUseSplit({ os: 'ios', isPad: false, verticalBarEdge: 'right', width: 920 }), true);
  assert.equal(shouldUseSplit({ os: 'ios', isPad: false, verticalBarEdge: 'left', width: 699 }), false);
  assert.equal(shouldUseSplit({ os: 'ios', isPad: false, verticalBarEdge: null, width: 844 }), false);
  assert.equal(shouldUseSplit({ os: 'ios', isPad: false, verticalBarEdge: null, width: 390 }), false);
});

test('shouldUseSplit enables iPadOS at >= 768 pt and disables narrow Slide Over / Split View', () => {
  assert.equal(shouldUseSplit({ os: 'ios', isPad: true, verticalBarEdge: null, width: 768 }), true);
  assert.equal(shouldUseSplit({ os: 'ios', isPad: true, verticalBarEdge: null, width: 820 }), true);
  assert.equal(shouldUseSplit({ os: 'ios', isPad: true, verticalBarEdge: null, width: 1024 }), true);
  assert.equal(shouldUseSplit({ os: 'ios', isPad: true, verticalBarEdge: null, width: 1366 }), true);
  assert.equal(shouldUseSplit({ os: 'ios', isPad: true, verticalBarEdge: null, width: 767 }), false);
  assert.equal(shouldUseSplit({ os: 'ios', isPad: true, verticalBarEdge: null, width: 320 }), false);
});

test('shouldUseSplit enables large Android tablets at >= 840 dp', () => {
  assert.equal(shouldUseSplit({ os: 'android', width: 840 }), true);
  assert.equal(shouldUseSplit({ os: 'android', width: 1280 }), true);
  assert.equal(shouldUseSplit({ os: 'android', width: 839 }), false);
  assert.equal(shouldUseSplit({ os: 'android', width: 412 }), false);
  assert.equal(shouldUseSplit({ os: 'android', width: 0 }), false);
  assert.equal(shouldUseSplit({ os: 'android', width: Number.NaN }), false);
});

test('sidebarWidthFor clamps between min and max widths', () => {
  assert.equal(sidebarWidthFor(768), SIDEBAR_MIN_WIDTH);
  assert.equal(sidebarWidthFor(1024), 328);
  assert.equal(sidebarWidthFor(1366), SIDEBAR_MAX_WIDTH);
  assert.equal(sidebarWidthFor(0), SIDEBAR_MIN_WIDTH);
});

test('readablePaddingX centers content on wide screens and preserves min padding', () => {
  assert.equal(readablePaddingX(390, 680, 16), 16);
  assert.equal(readablePaddingX(0, 760, 18), 18);
  assert.equal(readablePaddingX(986, 760, 18), 113);
});

test('detailLeftInset leaves iPhone Duo untouched and avoids double-padding open tablet sidebars', () => {
  assert.equal(detailLeftInset(48, true, false, true), 48);
  assert.equal(detailLeftInset(48, true, false, false), 0);
  assert.equal(detailLeftInset(48, true, true, false), 48);
  assert.equal(detailLeftInset(24, false, false, false), 24);
});

test('mobile app.json enables native iPadOS and rotation without inventing store/EAS IDs', () => {
  const raw = JSON.parse(readFileSync(new URL('../app.json', import.meta.url), 'utf8'));
  const expo = raw.expo;
  assert.equal(expo.ios.supportsTablet, true);
  assert.equal(expo.orientation, 'default');
  assert.equal(expo.ios.bundleIdentifier, 'ai.venky.mobile');
  assert.equal(expo.android.package, 'ai.venky.mobile');
  assert.equal(expo.ios.config.usesNonExemptEncryption, false);
  assert.equal(expo.owner, undefined);
  assert.equal(expo.extra?.eas?.projectId, undefined);
  const widgets = expo.plugins.find((p: unknown) => Array.isArray(p) && p[0] === 'expo-widgets');
  assert.equal(widgets[1].bundleIdentifier, 'ai.venky.mobile.LiveActivity');
  assert.equal(widgets[1].groupIdentifier, 'group.ai.venky.mobile');
});
