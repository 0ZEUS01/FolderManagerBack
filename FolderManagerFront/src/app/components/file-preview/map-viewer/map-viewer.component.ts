import { Component, OnInit, Input, Output, EventEmitter, AfterViewInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FileService, GeoJsonData, ShapefileMetadata } from '../../../services/file.service';
import * as L from 'leaflet';
import { Subscription } from 'rxjs';

interface LayerStyle extends L.PathOptions {
  color: string;
  weight: number;
  opacity: number;
  fillColor: string;
  fillOpacity: number;
}

@Component({
  selector: 'app-map-viewer',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './map-viewer.component.html',
  styleUrls: ['./map-viewer.component.scss']
})
export class MapViewerComponent implements OnInit, AfterViewInit, OnDestroy {
  @Input() fileId!: number;
  @Input() fileName: string = '';
  @Input() directFilePath: string = '';
  @Input() config: any = {};
  
  @Output() error = new EventEmitter<void>();
  
  map: L.Map | null = null;
  baseLayers: Record<string, L.TileLayer> = {};
  overlays: Record<string, L.Layer> = {};
  layerControl: L.Control.Layers | null = null;
  legend: L.Control | null = null;
  isLoading: boolean = true;
  metadata: ShapefileMetadata | null = null;
  attributeData: any[] = [];
  
  private subscriptions: Subscription[] = [];
  private geoJsonLayer: L.GeoJSON | null = null;
  
  constructor(private fileService: FileService) {}
  
  ngOnInit(): void {
    // Default config values
    this.config = {
      defaultZoom: this.config.defaultZoom || 5,
      defaultCenter: this.config.defaultCenter || [0, 0],
      tileProvider: this.config.tileProvider || 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      showMeasurementTools: this.config.showMeasurementTools !== undefined ? this.config.showMeasurementTools : true,
      ...this.config
    };
  }
  
  ngAfterViewInit(): void {
    // Initialize the map after view init
    this.initMap();
    
    // Try loading from direct file path first if available
    if (this.directFilePath) {
      console.log('Attempting to load shapefile from direct path:', this.directFilePath);
      this.loadShapefileFromDirect();
    } else {
      // Load shapefile data from API
      this.loadShapefileData();
    }
  }
  
  ngOnDestroy(): void {
    // Clean up resources
    this.subscriptions.forEach(sub => sub.unsubscribe());
    
    if (this.map) {
      this.map.remove();
    }
  }
  
  private initMap(): void {
    // Create the map instance
    this.map = L.map('map', {
      center: this.config.defaultCenter as L.LatLngExpression,
      zoom: this.config.defaultZoom,
      layers: []
    });
    
    // Add base layers
    this.baseLayers = {
      'OpenStreetMap': L.tileLayer(this.config.tileProvider, {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      })
    };
    
    // Add satellite view
    if (this.config.satelliteProvider) {
      this.baseLayers['Satellite'] = L.tileLayer(this.config.satelliteProvider, {
        attribution: '&copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
      });
    } else {
      this.baseLayers['Satellite'] = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        attribution: '&copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
      });
    }
    
    // Add the OpenStreetMap tile layer to the map
    this.baseLayers['OpenStreetMap'].addTo(this.map);
    
    // Create layer control
    this.layerControl = L.control.layers(this.baseLayers, this.overlays, { collapsed: false });
    this.layerControl.addTo(this.map);
    
    // Add scale control
    L.control.scale().addTo(this.map);
  }
  
  private loadShapefileFromDirect(): void {
    // For shapefile loading from direct path, we'll still need to use the API endpoints
    // because we need server-side processing to convert the shapefile to GeoJSON
    this.loadShapefileData();
  }
  
  private loadShapefileData(): void {
    // Load GeoJSON data from shapefile
    this.isLoading = true;
    
    // Get the GeoJSON data with authentication
    const sub1 = this.fileService.getGeoJsonData(this.fileId).subscribe({
      next: (geoJson) => {
        // Create GeoJSON layer
        this.geoJsonLayer = L.geoJSON(geoJson as any, {
          style: (feature) => this.styleFeature(feature),
          onEachFeature: (feature, layer) => this.onEachFeature(feature, layer)
        });
        
        // Add to map and fit bounds
        if (this.geoJsonLayer && this.map) {
          this.geoJsonLayer.addTo(this.map);
          this.map.fitBounds(this.geoJsonLayer.getBounds());
        }
        
        // Add to overlays
        if (this.layerControl && this.geoJsonLayer) {
          this.overlays['Shapefile'] = this.geoJsonLayer;
          this.layerControl.addOverlay(this.geoJsonLayer, 'Shapefile');
        }
        
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error loading GeoJSON data:', err);
        this.error.emit();
        this.isLoading = false;
      }
    });
    
    // Get the metadata
    const sub2 = this.fileService.getShapefileMetadata(this.fileId).subscribe({
      next: (metadata) => {
        this.metadata = metadata;
        this.createLegend();
      },
      error: (err) => {
        console.error('Error loading metadata:', err);
      }
    });
    
    // Get attribute data
    const sub3 = this.fileService.getShapefileAttributes(this.fileId).subscribe({
      next: (attributes) => {
        this.attributeData = attributes;
      },
      error: (err) => {
        console.error('Error loading attribute data:', err);
      }
    });
    
    this.subscriptions.push(sub1, sub2, sub3);
  }
  
  private styleFeature(feature: GeoJSON.Feature | undefined): LayerStyle {
    // Default style
    const style: LayerStyle = {
      weight: 2,
      opacity: 1,
      color: '#3388ff',
      fillOpacity: 0.2,
      fillColor: '#3388ff'
    };
    
    // You can customize the style based on feature properties here
    if (feature?.properties) {
      // Example: Different color based on a specific property
      // if (feature.properties.category === 'residential') {
      //   style.fillColor = '#ff0000';
      // }
    }
    
    return style;
  }
  
  private onEachFeature(feature: GeoJSON.Feature, layer: L.Layer): void {
    // Bind popup with properties
    if (feature.properties) {
      let popupContent = '<div class="feature-popup">';
      
      // Add each property to the popup
      Object.entries(feature.properties).forEach(([key, value]) => {
        popupContent += `<div class="property"><strong>${key}:</strong> ${value}</div>`;
      });
      
      popupContent += '</div>';
      
      layer.bindPopup(popupContent);
    }
    
    // Add hover highlight
    layer.on({
      mouseover: (e: L.LeafletEvent) => this.highlightFeature(e),
      mouseout: (e: L.LeafletEvent) => this.resetHighlight(e)
    });
  }
  
  private highlightFeature(e: L.LeafletEvent): void {
    const layer = e.target as L.Path;
    
    layer.setStyle({
      weight: 5,
      color: '#666',
      dashArray: '',
      fillOpacity: 0.7
    });
    
    if (!L.Browser.ie && !L.Browser.opera && !L.Browser.edge) {
      layer.bringToFront();
    }
  }
  
  private resetHighlight(e: L.LeafletEvent): void {
    if (this.geoJsonLayer) {
      this.geoJsonLayer.resetStyle(e.target);
    }
  }
  
  private createLegend(): void {
    if (!this.map || !this.metadata) return;
    
    // Remove existing legend if any
    if (this.legend) {
      this.map.removeControl(this.legend);
    }
    
    // Create a legend control
    this.legend = new L.Control({ position: 'bottomright' });
    
    if (this.legend) {
      this.legend.onAdd = (map: L.Map): HTMLElement => {
        const div = L.DomUtil.create('div', 'info legend');
        
        div.innerHTML = `
          <h4>${this.metadata?.name || 'Shapefile'}</h4>
          <p>${this.metadata?.description || ''}</p>
          <div class="legend-item">
            <span class="legend-color" style="background:#3388ff"></span>
            <span>Shapefile data</span>
          </div>
        `;
        
        return div;
      };
      
      this.legend.addTo(this.map);
    }
  }
} 