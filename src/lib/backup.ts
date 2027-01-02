import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { dayKey } from './dates';
import { toGpx } from './gpx';
import { Backup, useStore } from './store';
import { cleanBackup } from './store/cleanBackup';
import { RunSession } from './types';

export async function exportBackup(): Promise<void> {
  await shareText(`gofit-backup-${dayKey()}.json`, JSON.stringify(await useStore.getState().toBackup()), 'application/json', 'Save your GoFit backup');
}

export const shareGpx = (run: RunSession) =>
  shareText(`gofit-${run.date}-${run.distance.toFixed(1)}km.gpx`, toGpx(run), 'application/gpx+xml', 'Send this activity');

async function shareText(name: string, text: string, mimeType: string, dialogTitle: string) {
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  file.create();
  file.write(text);
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle });
}

/** Returns null when the user cancels; throws if the file isn't a GoFit backup. */
export async function pickBackup(): Promise<Backup | null> {
  const picked = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'application/octet-stream', 'text/plain'], copyToCacheDirectory: true });
  if (picked.canceled) return null;
  const backup = cleanBackup(JSON.parse(await new File(picked.assets[0].uri).text()));
  if (!backup) throw new Error('not a backup');
  return backup;
}
