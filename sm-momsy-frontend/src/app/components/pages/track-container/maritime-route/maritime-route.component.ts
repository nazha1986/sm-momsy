// src/app/components/pages/track-container/maritime-route/maritime-route.component.ts - UPDATED
import { CommonModule } from '@angular/common';
import { 
  ChangeDetectionStrategy, 
  ChangeDetectorRef, 
  Component, 
  Input, 
  OnDestroy, 
  OnInit 
} from '@angular/core';
import { formatETA, formatRelativeTime, Tracking } from '../../../../models/tracking.model';

@Component({
  selector: 'app-maritime-route',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './maritime-route.component.html',
  styleUrls: ['./maritime-route.component.scss']
})
export class MaritimeRouteComponent implements OnInit, OnDestroy {
  @Input() tracking!: Tracking;

  // ==================== COMPONENT STATE ====================
  progress = 0;
  shipX = 0;
  progressDots = [25, 50, 75];
  uid = Math.random().toString(36).substring(7);

  // ==================== SVG DIMENSIONS (MOBILE FIRST) ====================
  svgWidth = 700;
  svgHeight = 180;
  margin = 60;
  centerY = 90;

  // ==================== ROUTE COORDINATES ====================
  startX = 60;
  endX = 640;
  routeLength = 580;

  // ==================== ELEMENT SIZES (MOBILE FIRST - LARGE) ====================
  portRadius = 14;
  portPulse = 4;
  ringOffset = 8;
  ringPulse = 8;
  ringStroke = 3;
  shipScale = 2.2;
  shipPulseRadius = 24;
  shipPulse = 8;
  pulseStroke = 2.5;
  dotRadius = 6;
  dotPulse = 4;
  routeStrokeWidth = 6;
  waveHeight = 50;
  waveStrokeWidth = 3;
  wavePatternWidth = 50;
  wavePatternHeight = 12;
  iconScale = 1.4;

  // ==================== FONT SIZES (MOBILE FIRST) ====================
  labelFontSize = 15;
  sublabelFontSize = 13;

  // ==================== LABEL POSITIONS ====================
  labelYTop = -36;
  labelYBottom = 38;
  shipLabelTop = -42;
  shipLabelBottom = 45;
  destLabelTop = -40;

  // ==================== SHADOWS ====================
  shadowOffset = 2;
  shadowBlur = 3;

  // ==================== ANIMATIONS ====================
  dashArray = '14,6';
  dashOffset = '40';

  // ==================== WAVE PATHS ====================
  wavePathData = 'M0,6 Q12,0 25,6 T50,6';
  waveAnimValues = 'M0,6 Q12,0 25,6 T50,6;M0,6 Q12,12 25,6 T50,6;M0,6 Q12,0 25,6 T50,6';

  // ==================== VIEWBOX ====================
  viewBox = '0 0 700 180';

  // ==================== LIFECYCLE ====================
  private resizeListener?: () => void;

  constructor(private cdr: ChangeDetectorRef) {}

  ngOnInit() {
    this.adjustForScreenSize();
    this.updateVisualization();
    this.setupResizeListener();
  }

  ngOnDestroy() {
    if (this.resizeListener) {
      window.removeEventListener('resize', this.resizeListener);
    }
  }

  // ==================== SCREEN SIZE ADJUSTMENT ====================
  private adjustForScreenSize() {
    const width = window.innerWidth;

    if (width > 1024) {
      // DESKTOP - elementi più piccoli e raffinati
      this.svgHeight = 140;
      this.centerY = 70;
      this.margin = 60;
      this.portRadius = 10;
      this.portPulse = 3;
      this.ringOffset = 6;
      this.ringPulse = 6;
      this.ringStroke = 2.5;
      this.shipScale = 1.4;
      this.shipPulseRadius = 18;
      this.shipPulse = 6;
      this.pulseStroke = 2;
      this.dotRadius = 4.5;
      this.dotPulse = 3;
      this.routeStrokeWidth = 5;
      this.waveHeight = 38;
      this.waveStrokeWidth = 2;
      this.wavePatternWidth = 45;
      this.wavePatternHeight = 10;
      this.iconScale = 1.2;
      this.labelFontSize = 13;
      this.sublabelFontSize = 11;
      this.labelYTop = -28;
      this.labelYBottom = 30;
      this.shipLabelTop = -44;
      this.shipLabelBottom = 45;
      this.destLabelTop = -32;
      this.shadowOffset = 1;
      this.shadowBlur = 2;
      this.dashArray = '12,5';
      this.dashOffset = '34';
      this.wavePathData = 'M0,5 Q11,0 22.5,5 T45,5';
      this.waveAnimValues = 'M0,5 Q11,0 22.5,5 T45,5;M0,5 Q11,10 22.5,5 T45,5;M0,5 Q11,0 22.5,5 T45,5';} else if (width > 640) {
      // TABLET - dimensioni intermedie
      this.svgHeight = 160;
      this.centerY = 80;
      this.portRadius = 12;
      this.portPulse = 3.5;
      this.ringOffset = 7;
      this.ringPulse = 7;
      this.ringStroke = 2.8;
      this.shipScale = 1.8;
      this.shipPulseRadius = 21;
      this.shipPulse = 7;
      this.pulseStroke = 2.3;
      this.dotRadius = 5.5;
      this.dotPulse = 3.5;
      this.routeStrokeWidth = 5.5;
      this.waveHeight = 44;
      this.waveStrokeWidth = 2.5;
      this.wavePatternWidth = 48;
      this.wavePatternHeight = 11;
      this.iconScale = 1.3;
      this.labelFontSize = 14;
      this.sublabelFontSize = 12;
      this.labelYTop = -32;
      this.labelYBottom = 34;
      this.shipLabelTop = -38;
      this.shipLabelBottom = 38;
      this.destLabelTop = -36;
      this.shadowOffset = 1.5;
      this.shadowBlur = 2.5;
      this.dashArray = '13,5.5';
      this.dashOffset = '37';
      this.wavePathData = 'M0,5.5 Q11.5,0 24,5.5 T48,5.5';
      this.waveAnimValues = 'M0,5.5 Q11.5,0 24,5.5 T48,5.5;M0,5.5 Q11.5,11 24,5.5 T48,5.5;M0,5.5 Q11.5,0 24,5.5 T48,5.5';
    }

    // MOBILE mantiene i valori di default già impostati (più grandi)
    this.viewBox = `0 0 ${this.svgWidth} ${this.svgHeight}`;
    this.startX = this.margin;
    this.endX = this.svgWidth - this.margin;
    this.routeLength = this.endX - this.startX;
    this.cdr.markForCheck();
  }

  // ==================== RESIZE LISTENER ====================
  private setupResizeListener() {
    let resizeTimeout: any;
    this.resizeListener = () => {
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(() => {
        this.adjustForScreenSize();
        this.updateVisualization();
      }, 150);
    };
    window.addEventListener('resize', this.resizeListener, { passive: true });
  }

  // ==================== UPDATE VISUALIZATION ====================
  /**
   * ✅ UPDATED: Uses unified progress from backend
   * Gets progress.overallProgress instead of voyageProgress.progressPercentage
   */
  private updateVisualization(): void {
    // ✅ Get progress from unified progress object
    if (this.tracking.progress?.overallProgress !== undefined) {
      this.progress = Math.min(Math.max(Math.round(this.tracking.progress.overallProgress), 0), 100);
    } else {
      // Fallback to computed progress if backend doesn't provide it
      this.progress = Math.min(Math.max(Math.round(this.tracking.progressPercentage), 0), 100);
    }

    // ✅ Position ship based on progress
    if (this.progress < 10) {
      this.shipX = this.startX + (this.routeLength * 0.10);
    } else {
      this.shipX = this.startX + (this.routeLength * this.progress / 100);
    }
  }

  // ==================== WAKE CALCULATIONS ====================
  getWakeSize(): { rx: number; ry: number } {
    const baseRx = 26 * this.shipScale;
    const baseRy = 5 * this.shipScale;

    // Smaller wake when progress is very low
    if (this.progress < 10) {
      return { rx: baseRx * 0.6, ry: baseRy * 0.6 };
    }
    return { rx: baseRx, ry: baseRy };
  }

  getWakeOpacity(): number {
    // Less visible wake at very low progress
    if (this.progress < 5) return 0.1;
    if (this.progress < 10) return 0.15;
    return 0.2;
  }

  // ==================== STATUS HELPERS ====================
  getStatusLabel(status?: string): string {
    if (!status) return 'Unknown';
    return status
      .replace(/_/g, ' ')
      .toLowerCase()
      .replace(/\b\w/g, l => l.toUpperCase());
  }

  // ==================== TEMPLATE HELPERS ====================
  formatETA = formatETA;
  formatRelativeTime = formatRelativeTime;
  Math = Math;
}