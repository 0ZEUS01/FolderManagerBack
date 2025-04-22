import { EnvironmentConfig } from './environment.interface';

export const environment: EnvironmentConfig = {
  production: true,
  apiUrl: '/FolderManagerBack',  // This will be relative to where the app is hosted
  uploadedFilesPath: '/uploaded_files',
  previewableTypes: {
    image: ['png', 'jpg', 'jpeg', 'gif', 'bmp', 'svg'],
    document: ['pdf', 'txt', 'md'],
    geo: ['shp']
  },
  mapConfig: {
    defaultZoom: 5,
    defaultCenter: [0, 0],
    tileProvider: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
  }
};

export type Environment = typeof environment;

export const API_URL = environment.apiUrl; 