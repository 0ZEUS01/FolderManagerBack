export interface EnvironmentConfig {
  production: boolean;
  apiUrl: string;
  uploadedFilesPath?: string;
  previewableTypes: {
    image: string[];
    document: string[];
    geo: string[];
  };
  mapConfig: {
    defaultZoom: number;
    defaultCenter: [number, number];
    tileProvider: string;
  };
} 