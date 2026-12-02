import * as ImagePicker from 'expo-image-picker';

import { PHOTO_MAX_BYTES } from '../constants/hostRegistration';

// A foto passa do limite de tamanho do back-end
export class PhotoTooLargeError extends Error {
  constructor() {
    super('PHOTO_TOO_LARGE');
  }
}

// Abre a galeria do aparelho e devolve o endereço local da foto escolhida, ou null se o usuário cancelar.
// A galeria do sistema não pede permissão (docs do Expo SDK 58)
export async function pickPhoto(): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: false,
    quality: 0.8,
  });

  if (result.canceled) {
    return null;
  }

  const asset = result.assets[0];
  if (asset.fileSize && asset.fileSize > PHOTO_MAX_BYTES) {
    throw new PhotoTooLargeError();
  }
  return asset.uri;
}

// O usuário negou o acesso à câmera
export class CameraPermissionError extends Error {
  constructor() {
    super('CAMERA_PERMISSION_DENIED');
  }
}

// Foto pronta para o envio multipart: endereço local, nome e tipo do arquivo
export type TakenPhoto = {
  uri: string;
  name: string;
  type: string;
};

// Abre a câmera do aparelho e devolve a foto tirada, ou null se o usuário cancelar.
// A câmera sempre pede permissão (docs do Expo SDK 58). Na web, só funciona chamada direto de um toque.
export async function takePhoto(): Promise<TakenPhoto | null> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) {
    throw new CameraPermissionError();
  }

  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    allowsEditing: false,
    quality: 0.8,
  });

  if (result.canceled) {
    return null;
  }

  const asset = result.assets[0];
  if (asset.fileSize && asset.fileSize > PHOTO_MAX_BYTES) {
    throw new PhotoTooLargeError();
  }
  return {
    uri: asset.uri,
    name: asset.fileName ?? `pet-${Date.now()}.jpg`,
    type: asset.mimeType ?? 'image/jpeg',
  };
}
