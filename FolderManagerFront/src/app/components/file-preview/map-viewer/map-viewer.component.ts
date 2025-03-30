import { Component, OnInit, AfterViewInit, Input, Output, EventEmitter, ViewChild, ElementRef, OnDestroy } from '@angular/core';
import { CommonModule, NgClass, NgIf } from '@angular/common';
import { FileService, GeoJsonData, ShapefileMetadata } from '../../../services/file.service';
import { ToastService } from '../../../services/toast.service';
import * as L from 'leaflet';

@Component({
  selector: 'app-map-viewer',
  standalone: true,
  imports: [CommonModule, NgClass, NgIf],
  templateUrl: './map-viewer.component.html',
  styleUrls: ['./map-viewer.component.scss']
})
export class MapViewerComponent implements OnInit, AfterViewInit, OnDestroy {
  @Input() fileId: number | undefined;
  @Input() fileName: string = '';
  @Input() fileUrl: string = '';
  @Input() previewMode: boolean = true;
  
  @Output() fullscreenChange = new EventEmitter<boolean>();
  @Output() error = new EventEmitter<void>();
  
  @ViewChild('mapContainer') mapContainer!: ElementRef;
  
  private map: L.Map | null = null;
  private geoJsonLayer: L.GeoJSON | null = null;
  
  isFullscreen: boolean = false;
  isLoading: boolean = true;
  loadingProgress: number = 0;
  
  // Data properties
  geoJsonData: GeoJsonData | null = null;
  metadata: ShapefileMetadata | null = null;
  attributes: any[] = [];
  bounds: any = null;
  isPlaceholderData: boolean = false; // Flag to indicate if we're showing placeholder data
  
  // Component info for different shapefile components
  componentInfo: {
    title: string;
    description: string;
    icon: string;
  } = {
    title: 'Shapefile Information',
    description: '',
    icon: 'globe'
  };

  // Flag to indicate if we're viewing a non-shp component
  isNonShpComponent: boolean = false;
  fileExtension: string = '';
  baseFileName: string = '';
  actualShpFileId: number | undefined;
  
  constructor(
    private fileService: FileService,
    private toastService: ToastService
  ) {}
  
  ngOnInit(): void {
    // Load required Leaflet CSS
    const leafletCss = document.createElement('link');
    leafletCss.rel = 'stylesheet';
    leafletCss.href = 'https://unpkg.com/leaflet@1.9.3/dist/leaflet.css';
    leafletCss.integrity = 'sha256-kLaT2GOSpHechhsozzB+flnD+zUyjE2LlfWPgU04xyI=';
    leafletCss.crossOrigin = '';
    document.head.appendChild(leafletCss);
    
    // Determine file extension and base name
    if (this.fileName) {
      const lastDotIndex = this.fileName.lastIndexOf('.');
      if (lastDotIndex > 0) {
        this.fileExtension = this.fileName.substring(lastDotIndex + 1).toLowerCase();
        this.baseFileName = this.fileName.substring(0, lastDotIndex);
      }
      
      // Set component info based on file extension
      this.setupComponentInfo();
    }
  }
  
  private setupComponentInfo(): void {
    switch (this.fileExtension) {
      case 'shp':
        this.componentInfo = {
          title: 'Shapefile Geometry',
          description: 'The main file containing the geometry data of the shapefile.',
          icon: 'globe'
        };
        break;
      case 'dbf':
        this.componentInfo = {
          title: 'Attribute Data',
          description: 'Contains attribute data for each shape in the .shp file, in a dBase format.',
          icon: 'table'
        };
        this.isNonShpComponent = true;
        break;
      case 'shx':
        this.componentInfo = {
          title: 'Index File',
          description: 'A spatial index file that enables software to seek forward and backward through the .shp file quickly.',
          icon: 'index'
        };
        this.isNonShpComponent = true;
        break;
      case 'prj':
        this.componentInfo = {
          title: 'Projection Information',
          description: 'Contains the coordinate system and projection information for the shapefile.',
          icon: 'map'
        };
        this.isNonShpComponent = true;
        break;
      case 'cpg':
        this.componentInfo = {
          title: 'Character Encoding',
          description: 'Specifies the code page for identifying the character encoding to be used.',
          icon: 'font'
        };
        this.isNonShpComponent = true;
        break;
      default:
        this.componentInfo = {
          title: 'Shapefile Component',
          description: 'A component of a shapefile dataset.',
          icon: 'file'
        };
    }
  }
  
  ngAfterViewInit(): void {
    console.log('MapViewerComponent.ngAfterViewInit called');
    console.log('Map container element:', this.mapContainer?.nativeElement);
    
    // Create the map after the view is initialized with a slight delay
    // to ensure the DOM element is fully rendered
    setTimeout(() => {
      try {
        if (!this.mapContainer) {
          console.error('Map container element not found');
          this.handleError('Map container not available');
          return;
        }
        
        this.initMap();
        
        // If we're viewing a non-shp component, try to find the actual .shp file
        if (this.isNonShpComponent && this.fileId) {
          this.findShpFile();
        } else {
          this.loadShapefileData();
        }
      } catch (error) {
        console.error('Error in ngAfterViewInit:', error);
        this.handleError('Failed to initialize map component');
      }
    }, 300); // Increased timeout to ensure DOM is fully rendered
  }
  
  ngOnDestroy(): void {
    // Clean up the map when the component is destroyed
    if (this.map) {
      this.map.remove();
      this.map = null;
    }
  }
  
  private initMap(): void {
    console.log('Initializing map');
    
    try {
      // Initialize the map with default view
      this.map = L.map(this.mapContainer.nativeElement).setView([0, 0], 2);
      
      console.log('Map initialized');
      
      // Add the OpenStreetMap tiles
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      }).addTo(this.map);
      
      console.log('Map tiles added');
      
      // Add a scale control
      L.control.scale().addTo(this.map);
    } catch (error) {
      console.error('Error initializing map:', error);
      this.handleError('Failed to initialize map');
    }
  }
  
  /**
   * For non-shp components, find the corresponding .shp file
   */
  private findShpFile(): void {
    if (!this.fileId) {
      console.error('[MAP VIEWER] No file ID provided for findShpFile');
      this.handleError('No file ID provided');
      return;
    }
    
    console.log(`[MAP VIEWER] Looking for .shp file with base name: ${this.baseFileName}`);
    console.log(`[MAP VIEWER] Current file extension: ${this.fileExtension}`);
    console.log(`[MAP VIEWER] Current file ID: ${this.fileId}`);
    
    this.fileService.findShapefileComponent(this.fileId, 'shp').subscribe({
      next: (shpFileId) => {
        console.log(`[MAP VIEWER] Found .shp file with ID: ${shpFileId}`);
        this.actualShpFileId = shpFileId;
        console.log(`[MAP VIEWER] Will load data using shpFileId: ${this.actualShpFileId}`);
        this.loadShapefileData();
      },
      error: (err) => {
        console.error('[MAP VIEWER] Error finding .shp file:', err);
        // Even if we couldn't find the .shp file, try to load data with the current file
        console.log('[MAP VIEWER] Falling back to current file for data loading');
        this.loadShapefileData();
      }
    });
  }
  
  private loadShapefileData(): void {
    // Check if we have either the original fileId or the found .shp fileId
    if (!this.fileId && !this.actualShpFileId) {
      console.error('[MAP VIEWER] No valid file ID provided for loadShapefileData');
      this.handleError('No valid file ID provided');
      return;
    }
    
    // Store actual fileId to use (either the original or the found .shp file)
    const fileId = this.actualShpFileId || this.fileId;
    console.log('[MAP VIEWER] Loading shapefile data for fileId:', fileId);
    console.log('[MAP VIEWER] Original fileId:', this.fileId);
    console.log('[MAP VIEWER] Actual .shp fileId:', this.actualShpFileId);
    
    this.isLoading = true;
    this.loadingProgress = 10;
    
    // Load the GeoJSON data from the shapefile
    this.fileService.getGeoJsonData(fileId!).subscribe({
      next: (data) => {
        console.log('[MAP VIEWER] Received GeoJSON data:', JSON.stringify(data));
        this.geoJsonData = data;
        this.loadingProgress = 40;
        
        // Load metadata about the shapefile
        this.fileService.getShapefileMetadata(fileId!).subscribe({
          next: (metadata) => {
            console.log('[MAP VIEWER] Received shapefile metadata:', metadata);
            this.metadata = metadata;
            this.loadingProgress = 60;
            
            // Get attribute data from the shapefile
            this.fileService.getShapefileAttributes(fileId!).subscribe({
              next: (attributes) => {
                console.log('[MAP VIEWER] Received shapefile attributes:', attributes);
                this.attributes = attributes;
                this.loadingProgress = 80;
                
                // Get bounds of the shapefile
                this.fileService.getShapefileBounds(fileId!).subscribe({
                  next: (bounds) => {
                    console.log('[MAP VIEWER] Received shapefile bounds:', bounds);
                    this.bounds = bounds;
                    this.loadingProgress = 100;
                    
                    // Add the GeoJSON data to the map
                    this.displayGeoJsonOnMap();
                    
                    this.isLoading = false;
                  },
                  error: (err) => {
                    console.error('[MAP VIEWER] Error loading shapefile bounds:', err);
                    this.handleError('Failed to load shapefile bounds');
                  }
                });
              },
              error: (err) => {
                console.error('[MAP VIEWER] Error loading shapefile attributes:', err);
                this.handleError('Failed to load shapefile attributes');
              }
            });
          },
          error: (err) => {
            console.error('[MAP VIEWER] Error loading shapefile metadata:', err);
            this.handleError('Failed to load shapefile metadata');
          }
        });
      },
      error: (err) => {
        console.error('[MAP VIEWER] Error loading GeoJSON data:', err);
        this.handleError('Failed to load GeoJSON data from shapefile');
      }
    });
  }
  
  private displayGeoJsonOnMap(): void {
    if (!this.map) {
      console.error('[MAP VIEWER] Map not initialized');
      return;
    }
    
    if (!this.geoJsonData) {
      console.error('[MAP VIEWER] No GeoJSON data available');
      return;
    }
    
    console.log('[MAP VIEWER] Displaying GeoJSON on map. Data type:', typeof this.geoJsonData);
    console.log('[MAP VIEWER] GeoJSON features count:', this.geoJsonData.features?.length || 'undefined');
    
    // Check if this is placeholder data
    this.checkForPlaceholderData();
    
    // Log coordinates of each feature for debugging
    if (this.geoJsonData.features && this.geoJsonData.features.length > 0) {
      console.log('[MAP VIEWER] First feature type:', this.geoJsonData.features[0].geometry?.type);
      console.log('[MAP VIEWER] First feature coordinates:', JSON.stringify(this.geoJsonData.features[0].geometry?.coordinates));
      
      // Check if all features have the same coordinates (which would indicate a placeholder)
      if (this.geoJsonData.features.length > 1) {
        let sameCoordinates = true;
        const firstCoords = JSON.stringify(this.geoJsonData.features[0].geometry?.coordinates);
        
        for (let i = 1; i < this.geoJsonData.features.length; i++) {
          const coords = JSON.stringify(this.geoJsonData.features[i].geometry?.coordinates);
          if (coords !== firstCoords) {
            sameCoordinates = false;
            break;
          }
        }
        
        console.log('[MAP VIEWER] All features have the same coordinates:', sameCoordinates);
        if (sameCoordinates) {
          console.warn('[MAP VIEWER] ISSUE DETECTED: All features have identical coordinates. This indicates placeholder data.');
          this.isPlaceholderData = true;
        }
      }
    }
    
    console.log('[MAP VIEWER] Full GeoJSON data:', JSON.stringify(this.geoJsonData));
    
    try {
      // Add the GeoJSON layer to the map
      this.geoJsonLayer = L.geoJSON(this.geoJsonData as any, {
        style: (feature) => {
          console.log('[MAP VIEWER] Styling feature:', feature);
          return {
            color: '#3388ff',
            weight: 2,
            fillOpacity: 0.4
          };
        },
        onEachFeature: (feature, layer) => {
          console.log('[MAP VIEWER] Processing feature:', feature);
          // Add a popup with feature properties
          if (feature.properties) {
            const popupContent = this.createPopupContent(feature.properties);
            layer.bindPopup(popupContent);
          }
        }
      }).addTo(this.map);
      
      console.log('[MAP VIEWER] GeoJSON layer added to map');
      
      // Log the number of layers created
      if (this.geoJsonLayer) {
        // Access the internal _layers object to count features
        // Use type assertion to avoid TypeScript error
        const geoJsonAny = this.geoJsonLayer as any;
        const layersCount = Object.keys(geoJsonAny._layers || {}).length;
        console.log(`[MAP VIEWER] Number of features rendered on map: ${layersCount}`);
      }
      
      // Zoom to the layer's bounds
      if (this.geoJsonLayer.getBounds().isValid()) {
        console.log('[MAP VIEWER] Zooming to GeoJSON bounds:', this.geoJsonLayer.getBounds());
        this.map.fitBounds(this.geoJsonLayer.getBounds());
      } else if (this.bounds) {
        // Use bounds from the metadata if available
        console.log('[MAP VIEWER] Using metadata bounds:', this.bounds);
        const southWest = L.latLng(this.bounds.south, this.bounds.west);
        const northEast = L.latLng(this.bounds.north, this.bounds.east);
        const bounds = L.latLngBounds(southWest, northEast);
        this.map.fitBounds(bounds);
      }
    } catch (error) {
      console.error('[MAP VIEWER] Error displaying GeoJSON on map:', error);
      this.handleError('Failed to display shapefile data on map');
    }
  }
  
  private createPopupContent(properties: any): string {
    let content = '<div class="shapefile-popup">';
    
    // Add each property to the popup
    for (const key in properties) {
      if (properties.hasOwnProperty(key)) {
        content += `<div><strong>${key}:</strong> ${properties[key]}</div>`;
      }
    }
    
    content += '</div>';
    return content;
  }
  
  toggleFullscreen(): void {
    this.isFullscreen = !this.isFullscreen;
    this.fullscreenChange.emit(this.isFullscreen);
    
    // Update the map size when the container size changes
    setTimeout(() => {
      if (this.map) {
        this.map.invalidateSize();
        
        // Re-fit bounds if needed
        if (this.geoJsonLayer && this.geoJsonLayer.getBounds().isValid()) {
          this.map.fitBounds(this.geoJsonLayer.getBounds());
        }
      }
    }, 100);
  }
  
  private handleError(message: string): void {
    console.error(message);
    this.toastService.show(message, 'error');
    this.isLoading = false;
    this.error.emit();
  }

  /**
   * Check if the received GeoJSON data is placeholder data
   */
  private checkForPlaceholderData(): void {
    if (!this.geoJsonData || !this.geoJsonData.features || this.geoJsonData.features.length === 0) {
      return;
    }
    
    // Method 1: Check for "error" property in the first feature's properties
    const firstFeature = this.geoJsonData.features[0];
    if (firstFeature.properties && firstFeature.properties.error) {
      console.log('[MAP VIEWER] Detected placeholder data - error property found:', firstFeature.properties.error);
      this.isPlaceholderData = true;
      return;
    }
    
    // Method 2: Check if all features are points at [0,0]
    let zeroCoordinatesCount = 0;
    for (const feature of this.geoJsonData.features) {
      if (feature.geometry && feature.geometry.type === 'Point') {
        const coords = feature.geometry.coordinates;
        if (Array.isArray(coords) && coords.length >= 2 && coords[0] === 0 && coords[1] === 0) {
          zeroCoordinatesCount++;
        }
      }
    }
    
    // If all features are points at [0,0], it's likely placeholder data
    if (zeroCoordinatesCount === this.geoJsonData.features.length) {
      console.log('[MAP VIEWER] Detected placeholder data - all features are points at [0,0]');
      this.isPlaceholderData = true;
    }
  }
} 