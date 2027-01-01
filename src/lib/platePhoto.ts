import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

export interface PlatePhoto { uri: string; jpeg: string }

/** Big enough to tell dal from sambar, small enough to send on a weak connection. */
const LONG_SIDE = 1024;

async function shrink(asset: ImagePicker.ImagePickerAsset): Promise<PlatePhoto | null> {
  const context = ImageManipulator.manipulate(asset.uri);
  if (Math.max(asset.width, asset.height) > LONG_SIDE) context.resize(asset.width >= asset.height ? { width: LONG_SIDE } : { height: LONG_SIDE });
  // Saving again also drops the location and other details cameras hide in a photo.
  const image = await (await context.renderAsync()).saveAsync({ compress: 0.7, format: SaveFormat.JPEG, base64: true });
  return image.base64 ? { uri: image.uri, jpeg: image.base64 } : null;
}

/** Null when cancelled, 'denied' when the camera isn't allowed. */
export async function takePlatePhoto(from: 'camera' | 'gallery'): Promise<PlatePhoto | null | 'denied'> {
  if (from === 'camera' && !(await ImagePicker.requestCameraPermissionsAsync()).granted) return 'denied';
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 };
  const result = from === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  return result.canceled || !result.assets[0] ? null : shrink(result.assets[0]);
}
