import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { dayKey } from './dates';
import { Backup, useStore } from './store';

export async function exportBackup(): Promise<void> {
  const file = new File(Paths.cache, `gofit-backup-${dayKey()}.json`);
  if (file.exists) file.delete();
  file.create();
  file.write(JSON.stringify(useStore.getState().toBackup()));
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Save your GoFit backup' });
}

/** Returns null when the user cancels; throws if the file isn't a GoFit backup. */
export async function pickBackup(): Promise<Backup | null> {
  const picked = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'application/octet-stream', 'text/plain'], copyToCacheDirectory: true });
  if (picked.canceled) return null;
  const data = JSON.parse(await new File(picked.assets[0].uri).text()) as Backup;
  if (data?.app !== 'gofit' || typeof data.data !== 'object' || !Array.isArray(data.data.runs)) throw new Error('not a backup');
  return data;
}
