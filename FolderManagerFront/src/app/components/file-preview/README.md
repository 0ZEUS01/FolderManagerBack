# File Preview Component

## Overview
The File Preview Component is responsible for displaying file content directly in the application without requiring users to download files. It provides specialized viewers for different file types including images, PDF documents, and geographic data (.shp files).

## Features

### Core Features
- **Universal Preview Interface**: Consistent user interface across all file types
- **Type Detection**: Automatic detection of file types and rendering of appropriate viewer
- **Responsive Design**: Adapts to all screen sizes and orientations
- **Download Option**: Quick download access from the preview
- **Share Functionality**: Generate shareable links to files

### Supported File Types

#### Image Files
- **Formats**: PNG, JPG, JPEG, GIF, BMP, SVG
- **Features**:
  - Zoom in/out
  - Rotate images
  - Full-screen mode
  - Image information display
  - Next/previous navigation when viewing multiple images

#### Document Files
- **Formats**: PDF
- **Features**:
  - Page navigation
  - Zoom controls
  - Page rotation
  - Text search
  - Document outline/bookmark navigation
  - Thumbnail view for quick navigation

#### Geographic Data Files
- **Formats**: SHP (Shapefile)
- **Features**:
  - Interactive map rendering
  - Layer control for multi-layer shapefiles
  - Feature property inspection
  - Zoom and pan controls
  - Measurement tools
  - Base map selection
  - Export to other formats (GeoJSON, KML)

## Component Structure

### Main Components

#### 1. FilePreviewComponent
- Container component that determines which specific viewer to load
- Handles file information retrieval and error states
- Manages the preview toolbar and actions

#### 2. ImageViewerComponent
- Specialized component for image rendering
- Implements zoom, rotation, and navigation features

#### 3. PdfViewerComponent
- PDF rendering and navigation
- Implements PDF.js for browser-based rendering

#### 4. MapViewerComponent
- Handles geographic data visualization
- Implements Leaflet.js for map rendering
- Processes Shapefile data using ShpJS

### Key Properties
```typescript
// FilePreviewComponent
@Input() fileId: number;
@Input() fileType: string;
@Input() fileName: string;
@Output() closePreview = new EventEmitter<void>();
@Output() downloadRequested = new EventEmitter<number>();

// MapViewerComponent
@Input() geoData: any; // GeoJSON data
@Input() metadata: any; // Shapefile metadata
@Input() attributeData: any; // Feature attributes
```

### Key Methods

#### FilePreviewComponent
```typescript
loadPreview(fileId: number): void
detectFileType(fileName: string): string
closeViewer(): void
downloadFile(): void
shareFile(): void
```

#### MapViewerComponent
```typescript
initializeMap(): void
loadShapefileData(geoData: any): void
toggleLayer(layerName: string, visible: boolean): void
showFeatureProperties(feature: any): void
setBasemap(basemapType: string): void
```

## Usage

### Basic Implementation
```typescript
<app-file-preview
  [fileId]="selectedFile.id"
  [fileType]="selectedFile.type"
  [fileName]="selectedFile.name"
  (closePreview)="hidePreview()"
  (downloadRequested)="downloadFile($event)"
></app-file-preview>
```

### Integration with Dashboard
```typescript
// dashboard.component.ts
showFilePreview(file: FileDTO): void {
  this.selectedFile = file;
  this.isPreviewOpen = true;
}

closePreview(): void {
  this.isPreviewOpen = false;
  this.selectedFile = null;
}

// dashboard.component.html
<div class="file-preview-container" *ngIf="isPreviewOpen">
  <app-file-preview
    [fileId]="selectedFile.id"
    [fileType]="selectedFile.fileType"
    [fileName]="selectedFile.name"
    (closePreview)="closePreview()"
    (downloadRequested)="downloadFile($event)"
  ></app-file-preview>
</div>
```

## Configuration Options

### Global Options
These options can be configured in the environment files:
```typescript
filePreview: {
  maxImageSize: 10000000, // Maximum size for direct image preview
  supportedImageTypes: ['image/png', 'image/jpeg', 'image/gif', 'image/bmp', 'image/svg+xml'],
  pdfViewerOptions: {
    defaultZoom: 1.0,
    enableTextSelection: true,
    showBorders: true
  },
  mapOptions: {
    defaultZoom: 5,
    defaultCenter: [0, 0],
    defaultBasemap: 'OpenStreetMap',
    availableBasemaps: [
      { name: 'OpenStreetMap', url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png' },
      { name: 'Satellite', url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}' }
    ]
  }
}
```

### Component Inputs
Individual preview instances can be configured with these inputs:
```typescript
<app-file-preview
  [fileId]="selectedFile.id"
  [fileType]="selectedFile.type"
  [fileName]="selectedFile.name"
  [showToolbar]="true"
  [allowFullScreen]="true"
  [initialZoom]="1.2"
  [mapConfig]="{defaultZoom: 7, showMeasurementTools: true}"
></app-file-preview>
```

## API Integration

### Required Backend Endpoints

#### File Content Retrieval
- **GET /api/files/{id}/preview**: Returns metadata and preview information
- **GET /api/files/{id}/content**: Streams the file content

#### Geographic Data Endpoints
- **GET /api/files/{id}/geo**: Returns GeoJSON representation of Shapefile
- **GET /api/files/{id}/geo/metadata**: Returns Shapefile metadata
- **GET /api/files/{id}/geo/attributes**: Returns feature attribute data
- **GET /api/files/{id}/geo/bounds**: Returns geographic bounds of the Shapefile

### Response Formats

#### Preview Response
```json
{
  "id": 123,
  "name": "example.pdf",
  "size": 1048576,
  "type": "application/pdf",
  "previewAvailable": true,
  "previewType": "pdf",
  "url": "/api/files/123/content",
  "thumbnailUrl": "/api/files/123/thumbnail"
}
```

#### GeoJSON Response
```json
{
  "type": "FeatureCollection",
  "features": [
    {
      "type": "Feature",
      "geometry": {
        "type": "Polygon",
        "coordinates": [[[...coordinates]]]
      },
      "properties": {
        "name": "Feature name",
        "id": 1,
        "area": 1500
      }
    }
  ]
}
```

## Dependencies

### Required Packages
```json
{
  "pdfjs-dist": "^2.10.377",
  "ngx-image-viewer": "^1.0.0",
  "leaflet": "^1.7.1",
  "shpjs": "^3.5.0"
}
```

### Style Dependencies
```scss
// Required CSS imports
@import '~leaflet/dist/leaflet.css';
@import '~ngx-image-viewer/ngx-image-viewer.css';
```

## Browser Compatibility

| Browser | Image Viewer | PDF Viewer | Map Viewer |
|---------|--------------|------------|------------|
| Chrome  | ✓            | ✓          | ✓          |
| Firefox | ✓            | ✓          | ✓          |
| Edge    | ✓            | ✓          | ✓          |
| Safari  | ✓            | ✓          | ✓          |
| IE 11   | Partial      | Partial    | Partial    |

## Performance Considerations

### Image Optimization
- Images are resized on the server for preview
- Progressive loading for large images
- Thumbnail generation for faster initial loading

### PDF Optimization
- Pages are loaded on-demand
- Initial render is limited to first few pages
- Text layer is loaded asynchronously

### Shapefile Processing
- Shapefile data is converted to GeoJSON on the server
- Large shapefiles use a tiled approach
- Feature attributes are loaded on-demand
- Attribute filtering is done server-side

## Security Considerations

### Content Security
- Content Security Policy (CSP) headers for external resources
- Sanitization of all HTML content
- CORS configuration for external maps and resources

### Access Control
- File access respects user permissions
- Preview URLs are time-limited and tokenized
- Download tracking for audit purposes

## Troubleshooting

### Common Issues

#### Image Viewer
- **Issue**: Images appear blurry
  - **Solution**: Check if server is resizing images correctly
  - **Solution**: Verify original image resolution
  
- **Issue**: Images don't load
  - **Solution**: Verify CORS settings
  - **Solution**: Check file format support in browser

#### PDF Viewer
- **Issue**: PDF fails to render
  - **Solution**: Check PDF format compliance
  - **Solution**: Verify PDF.js worker is correctly loaded
  - **Solution**: Try a different browser

#### Map Viewer
- **Issue**: Shapefile doesn't render
  - **Solution**: Ensure shapefile includes all required components (.shp, .dbf, .shx)
  - **Solution**: Check shapefile projection
  - **Solution**: Verify browser WebGL support

- **Issue**: Map is slow with large shapefiles
  - **Solution**: Enable server-side simplification
  - **Solution**: Reduce feature detail level
  - **Solution**: Use feature clustering

## Customization

### Theme Customization
The component supports custom theming:
```scss
:host {
  --preview-background: #f5f5f5;
  --preview-toolbar-background: #333;
  --preview-toolbar-color: #fff;
  --preview-border: 1px solid #ddd;
  --preview-border-radius: 4px;
  --map-feature-color: #3388ff;
  --map-highlight-color: #ff4433;
}
```

### Custom Controls
Add custom controls to the viewer:
```typescript
<app-file-preview [fileId]="123">
  <ng-container preview-toolbar>
    <button (click)="customAction()">Custom Action</button>
  </ng-container>
</app-file-preview>
```

## Accessibility

The component implements several accessibility features:
- Keyboard navigation for all viewers
- Screen reader support with ARIA attributes
- High contrast mode compatibility
- Focus management for modal dialogs
- Alternative text for controls and map features 