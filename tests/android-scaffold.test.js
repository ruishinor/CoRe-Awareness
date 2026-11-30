import {test} from 'bun:test';
import assert from 'node:assert/strict';
import {ANDROID_PROJECT_FILES} from '../src/data/androidProjectFiles.ts';

test('Android source export keeps tracking disabled and states its validation limits', () => {
  const file = path => {
    const entry = ANDROID_PROJECT_FILES.find(entry => entry.path === path);
    assert.ok(entry, path);
    return entry.code;
  };
  const manifest = file('app/src/main/AndroidManifest.xml');
  const main = file('app/src/main/java/com/civtak/MainActivity.kt');
  const service = file('app/src/main/java/com/civtak/service/CivTakBackgroundService.kt');
  const guide = file('README.md');

  assert.match(manifest, /android:allowBackup="false"/);
  assert.match(manifest, /android:usesCleartextTraffic="false"/);
  assert.match(manifest, /android:name="\.service\.CivTakBackgroundService"\s+android:enabled="false"\s+android:exported="false"/);
  assert.doesNotMatch(manifest, /ACCESS_BACKGROUND_LOCATION/);
  assert.doesNotMatch(main, /\b(?:startService|startForegroundService|startCivTakService)\s*\(/);
  assert.match(service, /\bSTART_NOT_STICKY\b/);
  assert.match(service, /Location tracking and data sharing are disabled/);
  assert.match(guide, /Native compilation and device behavior are unverified/);
  assert.match(guide, /Offline map import and terrain routing are unverified/);
});
