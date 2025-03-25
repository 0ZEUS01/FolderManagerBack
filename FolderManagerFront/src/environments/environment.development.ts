import { EnvironmentConfig } from './environment.interface';

export const environment: EnvironmentConfig = {
  production: false,
  apiUrl: 'http://localhost:8080',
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
