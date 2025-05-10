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
  protected readonly Object = Object;
  
  @Input() fileId: number | undefined;
  @Input() fileName: string = '';
  @Input() fileUrl: string = '';
  @Input() previewMode: boolean = true;
  
  @Output() fullscreenChange = new EventEmitter<boolean>();
  @Output() error = new EventEmitter<void>();
  
  @ViewChild('mapContainer') mapContainer!: ElementRef;
  
  private map: L.Map | null = null;
  private geoJsonLayer: L.GeoJSON | null = null;
  private tileLayer: L.TileLayer | null = null;
  
  isFullscreen: boolean = false;
  isLoading: boolean = true;
  loadingProgress: number = 0;
  isDarkTheme: boolean = true;
  
  // Map tile layer URLs
  private readonly lightTileUrl = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
  private readonly darkTileUrl = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
  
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
      case 'qix':
        this.componentInfo = {
          title: 'Spatial Index',
          description: 'An alternative spatial index format used by some GIS applications for faster spatial queries.',
          icon: 'search'
        };
        this.isNonShpComponent = true;
        break;
      case 'qmd':
        this.componentInfo = {
          title: 'Metadata File',
          description: 'Contains metadata information about the shapefile, including quality and description data.',
          icon: 'info-circle'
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
    // Create the map after the view is initialized with a slight delay
    // to ensure the DOM element is fully rendered
    setTimeout(() => {
      try {
        if (!this.mapContainer) {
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
    try {
      // Initialize the map with default view
      this.map = L.map(this.mapContainer.nativeElement).setView([0, 0], 2);
      
      // Add the tile layer based on current theme
      this.updateTileLayer();
      
      // Add a scale control
      L.control.scale().addTo(this.map);
    } catch (error) {
      this.handleError('Failed to initialize map');
    }
  }
  
  private updateTileLayer(): void {
    if (!this.map) return;

    // Remove existing tile layer if it exists
    if (this.tileLayer) {
      this.map.removeLayer(this.tileLayer);
    }

    // Create new tile layer based on theme
    const tileUrl = this.isDarkTheme ? this.darkTileUrl : this.lightTileUrl;
    const attribution = 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community';

    this.tileLayer = L.tileLayer(tileUrl, {
      maxZoom: 19,
      attribution: attribution
    }).addTo(this.map);
  }
  
  /**
   * For non-shp components, find the corresponding .shp file
   */
  private findShpFile(): void {
    if (!this.fileId) {
      this.handleError('No file ID provided');
      return;
    }
    
    // Search for the .shp file that matches our base name
    this.fileService.findShapefileComponent(this.fileId, 'shp')
      .subscribe({
        next: (shpFileId) => {
          if (shpFileId) {
            this.actualShpFileId = shpFileId;
            this.loadShapefileData();
          } else {
            // If we couldn't find a .shp file, try to load the current file anyway
            this.loadShapefileData();
          }
        },
        error: (err) => {
          // If there's an error finding the .shp file, attempt to load the data anyway
          this.loadShapefileData();
        }
      });
  }
  
  /**
   * Load the shapefile data from the server
   */
  private loadShapefileData(): void {
    // Use the actual shp file ID if we found one, otherwise use the current file ID
    const targetFileId = this.actualShpFileId || this.fileId;
    
    if (!targetFileId) {
      this.handleError('No file ID available to load data');
      return;
    }
    
    this.isLoading = true;
    this.loadingProgress = 10;
    
    // First, get the shapefile metadata
    this.fileService.getShapefileMetadata(targetFileId)
      .subscribe({
        next: (metadata) => {
          this.metadata = metadata;
          this.loadingProgress = 30;
          
          // Now get the actual GeoJSON data
          this.fileService.getGeoJsonData(targetFileId)
            .subscribe({
              next: (data) => {
                this.geoJsonData = data;
                this.loadingProgress = 90;
                
                // Check if we're dealing with placeholder data
                this.checkForPlaceholderData();
                
                if (this.geoJsonData) {
                  this.displayGeoJsonOnMap();
                } else {
                  this.handleError('No GeoJSON data available');
                }
                
                this.isLoading = false;
                this.loadingProgress = 100;
              },
              error: (err) => {
                this.handleError('Failed to load GeoJSON data');
              }
            });
        },
        error: (err) => {
          this.handleError('Failed to load shapefile metadata');
        }
      });
  }
  
  /**
   * Display the loaded GeoJSON data on the map
   */
  private displayGeoJsonOnMap(): void {
    if (!this.map || !this.geoJsonData || !this.geoJsonData.features) {
      this.handleError('Map or GeoJSON data not available');
      return;
    }
    
    try {
      // Remove any existing GeoJSON layer
      if (this.geoJsonLayer) {
        this.map.removeLayer(this.geoJsonLayer);
      }
      
      // Create a new GeoJSON layer with theme-aware styling
      this.geoJsonLayer = L.geoJSON(this.geoJsonData as any, {
        style: () => this.getGeoJsonStyle(),
        pointToLayer: (geoJsonPoint, latlng) => {
          return L.circleMarker(latlng, {
            radius: 8,
            fillColor: this.isDarkTheme ? "#ff9f40" : "#ff7800",
            color: this.isDarkTheme ? "#ffffff" : "#000000",
            weight: 1,
            opacity: 1,
            fillOpacity: 0.8
          });
        },
        onEachFeature: (feature, layer) => {
          if (feature.properties) {
            const filteredProps = Object.keys(feature.properties)
              .filter(key => feature.properties[key] !== null && feature.properties[key] !== undefined)
              .reduce((obj, key) => {
                obj[key] = feature.properties[key];
                return obj;
              }, {} as any);
            
            if (Object.keys(filteredProps).length > 0 && !this.attributes.length) {
              this.attributes = [filteredProps];
            }
            
            layer.bindPopup(this.createPopupContent(filteredProps));
          }
        }
      }).addTo(this.map);
      
      if (this.geoJsonLayer.getBounds().isValid()) {
        this.bounds = this.geoJsonLayer.getBounds();
        this.map.fitBounds(this.bounds);
      }
    } catch (error) {
      this.handleError('Failed to display GeoJSON data on map');
    }
  }
  
  /**
   * Create HTML content for feature popup
   */
  private createPopupContent(properties: any): string {
    let content = `<div class="feature-popup ${this.isDarkTheme ? 'dark-theme' : ''}">`;
    
    for (const key in properties) {
      content += `<div><strong>${key}:</strong> ${properties[key]}</div>`;
    }
    
    content += '</div>';
    return content;
  }
  
  /**
   * Toggle fullscreen mode
   */
  toggleFullscreen(): void {
    this.isFullscreen = !this.isFullscreen;
    this.fullscreenChange.emit(this.isFullscreen);
    
    // Refresh the map size after toggling fullscreen
    setTimeout(() => {
      if (this.map) {
        this.map.invalidateSize();
        
        // Fit to bounds again if available
        if (this.bounds && this.bounds.isValid && this.bounds.isValid()) {
          this.map.fitBounds(this.bounds);
        }
      }
    }, 100);
  }
  
  /**
   * Handle errors in the component
   */
  private handleError(message: string): void {
    this.isLoading = false;
    this.error.emit();
    this.toastService.error(`Map viewer error: ${message}`);
  }
  
  /**
   * Check if the data we received is placeholder data
   */
  private checkForPlaceholderData(): void {
    if (this.geoJsonData && this.geoJsonData.features) {
      const features = this.geoJsonData.features;
      if (features.length === 1 && features[0].properties && features[0].properties.isPlaceholder) {
        this.isPlaceholderData = true;
        this.toastService.warning('Unable to render actual shapefile. Showing a placeholder instead.');
      } else {
        this.isPlaceholderData = false;
      }
    }
  }
  
  toggleTheme(): void {
    this.isDarkTheme = !this.isDarkTheme;
    this.updateTileLayer();
    this.updateGeoJsonStyle();
  }
  
  private updateGeoJsonStyle(): void {
    if (!this.geoJsonLayer) return;

    const style = this.getGeoJsonStyle();
    this.geoJsonLayer.setStyle(style);
  }
  
  private getGeoJsonStyle(): L.PathOptions {
    return {
      color: this.isDarkTheme ? '#00ffff' : '#ffff00',
      weight: 3,
      opacity: 1,
      fillOpacity: 0.3,
      fillColor: this.isDarkTheme ? '#00ffff' : '#ffff00'
    };
  }
} 