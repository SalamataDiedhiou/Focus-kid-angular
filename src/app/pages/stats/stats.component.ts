import { Component, ElementRef, OnInit, AfterViewInit, ViewChild, HostListener } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { Router } from '@angular/router';

const DPR = window.devicePixelRatio || 1;

@Component({
  selector: 'app-stats',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './stats.component.html',
  styleUrl: './stats.component.css'
})
export class StatsComponent implements OnInit, AfterViewInit {
  @ViewChild('canvasScore') canvasScore!: ElementRef<HTMLCanvasElement>;
  @ViewChild('canvasErreurs') canvasErreurs!: ElementRef<HTMLCanvasElement>;
  @ViewChild('canvasTemps') canvasTemps!: ElementRef<HTMLCanvasElement>;
  @ViewChild('canvasDonut') canvasDonut!: ElementRef<HTMLCanvasElement>;

  patient: any = {
    prenom: 'Adam', nom: 'Moreau', age: 8, classe: 'CE2',
    profil: 'Inattention', objectif: "Améliorer l'attention visuelle.",
    seances: 14, score: 78, erreurs: 6, derniereSeance: '05/03/2026'
  };

  activePeriod = 7;
  ALL_SCORES: number[] = [];
  ALL_ERRORS: number[] = [];
  ALL_TIMES: number[] = [];
  DATES_ALL = ["17/02","19/02","21/02","23/02","25/02","26/02","28/02","01/03","02/03","03/03","04/03","05/03","06/03","07/03"];

  avgScore = 0;
  avgErrors = 0;
  progressDelta = 0;

  donutCenterHtml = '';
  donutLegendHtml = '';

  levels = [
    { name: "Niveau 1 — Clic ciblé", done: 12, total: 14, color: "#0891b2" },
    { name: "Niveau 2 — Séquence", done: 7, total: 14, color: "#7c3aed" }
  ];

  tableData: any[] = [];

  constructor(private router: Router, private location: Location) {
    const stored = localStorage.getItem('fk_patient');
    if (stored) {
      try {
        this.patient = { ...this.patient, ...JSON.parse(stored) };
      } catch (e) {}
    }
    
    let v = 45;
    for (let i = 0; i < 14; i++) {
      v = Math.min(100, Math.max(20, v + 2.5 + (Math.random() - .4) * 8));
      this.ALL_SCORES.push(Math.round(v));
      this.ALL_ERRORS.push(Math.max(0, Math.round((this.patient.erreurs + 4) + (Math.random() - .5) * 6)));
      this.ALL_TIMES.push(+(Math.max(1.5, 5 + (Math.random() - .5) * 1.2)).toFixed(1));
    }
  }

  get initials() {
    return (this.patient.prenom[0] + this.patient.nom[0]).toUpperCase();
  }

  ngOnInit() {}

  ngAfterViewInit() {
    this.render(this.activePeriod);
  }

  @HostListener('window:resize')
  onResize() {
    this.render(this.activePeriod);
  }

  goBack() {
    this.router.navigate(['/']);
  }

  goToConfig() {
    this.router.navigate(['/configuration']);
  }

  setPeriod(p: number) {
    this.activePeriod = p;
    this.render(p);
  }

  slice(n: number) {
    const k = Math.min(n, this.ALL_SCORES.length);
    return {
      scores: this.ALL_SCORES.slice(-k),
      errors: this.ALL_ERRORS.slice(-k),
      times: this.ALL_TIMES.slice(-k),
      dates: this.DATES_ALL.slice(-k)
    };
  }

  render(period: number) {
    if (!this.canvasScore) return; // not initialized
    const data = this.slice(period);
    
    const avg = (a: number[]) => Math.round(a.reduce((x, y) => x + y, 0) / a.length);
    this.avgScore = avg(data.scores);
    this.avgErrors = avg(data.errors);
    const prev = this.ALL_SCORES.slice(-period * 2, -period);
    this.progressDelta = this.avgScore - (prev.length ? avg(prev) : this.avgScore);

    this.drawLine(this.canvasScore.nativeElement, data.dates, [
      { data: data.scores, color: "#0891b2", fill: true },
      { data: Array(data.scores.length).fill(75), color: "#94a3b8", dash: true }
    ], 0, 100);

    this.drawBars(this.canvasErreurs.nativeElement, data.dates, data.errors, "#dc2626");
    this.drawBars(this.canvasTemps.nativeElement, data.dates, data.times, "#2563eb");

    this.drawDonut(this.canvasDonut.nativeElement, [
      { label: "Erreur de couleur", value: 38, color: "#f87171" },
      { label: "Erreur de taille", value: 27, color: "#fbbf24" },
      { label: "Lenteur", value: 20, color: "#a78bfa" }
    ]);

    this.buildTable(data);
  }

  setup(c: HTMLCanvasElement) {
    const p = c.parentElement;
    if (!p) return { ctx: c.getContext('2d'), w: 300, h: 180 };
    const w = p.clientWidth || 300;
    const h = p.clientHeight || 180;
    c.width = w * DPR; c.height = h * DPR;
    c.style.width = w + "px"; c.style.height = h + "px";
    const ctx = c.getContext("2d");
    if (ctx) ctx.scale(DPR, DPR);
    return { ctx, w, h };
  }

  drawLine(c: HTMLCanvasElement, labels: string[], datasets: any[], yMin: number, yMax: number) {
    const { ctx, w, h } = this.setup(c);
    if (!ctx) return;
    const pd = { t: 16, r: 16, b: 36, l: 40 };
    const cw = w - pd.l - pd.r, ch = h - pd.t - pd.b;
    const yr = yMax - yMin || 1;
    const xs = (i: number) => pd.l + i * (cw / Math.max(labels.length - 1, 1));
    const ys = (v: number) => pd.t + ch * (1 - (v - yMin) / yr);

    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = "#e5e7eb"; ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = pd.t + (ch / 4) * i;
      ctx.beginPath(); ctx.moveTo(pd.l, y); ctx.lineTo(pd.l + cw, y); ctx.stroke();
    }
    ctx.fillStyle = "#9ca3af"; ctx.font = "10px 'Nunito',sans-serif"; ctx.textAlign = "right";
    for (let i = 0; i <= 4; i++) {
      ctx.fillText(Math.round(yMin + (yr / 4) * (4 - i)).toString(), pd.l - 6, pd.t + (ch / 4) * i + 3);
    }
    ctx.textAlign = "center"; ctx.fillStyle = "#9ca3af";
    labels.forEach((l, i) => { if (labels.length <= 10 || i % 2 === 0) ctx.fillText(l, xs(i), h - pd.b + 16); });

    datasets.forEach(ds => {
      if (ds.fill) {
        ctx.beginPath();
        ctx.moveTo(xs(0), ys(ds.data[0]));
        ds.data.forEach((v: number, i: number) => { if (i > 0) ctx.lineTo(xs(i), ys(v)); });
        ctx.lineTo(xs(ds.data.length - 1), pd.t + ch);
        ctx.lineTo(xs(0), pd.t + ch); ctx.closePath();
        const g = ctx.createLinearGradient(0, pd.t, 0, pd.t + ch);
        g.addColorStop(0, ds.color + "30"); g.addColorStop(1, ds.color + "00");
        ctx.fillStyle = g; ctx.fill();
      }
      ctx.beginPath();
      ctx.strokeStyle = ds.color; ctx.lineWidth = ds.dash ? 1.5 : 2;
      ctx.setLineDash(ds.dash ? [5, 4] : []);
      ctx.lineJoin = "round";
      ds.data.forEach((v: number, i: number) => i === 0 ? ctx.moveTo(xs(i), ys(v)) : ctx.lineTo(xs(i), ys(v)));
      ctx.stroke(); ctx.setLineDash([]);
      if (!ds.dash) {
        ds.data.forEach((v: number, i: number) => {
          ctx.beginPath(); ctx.arc(xs(i), ys(v), 3.5, 0, Math.PI * 2);
          ctx.fillStyle = ds.color; ctx.fill();
          ctx.strokeStyle = "white"; ctx.lineWidth = 1.5; ctx.stroke();
        });
      }
    });
  }

  drawBars(c: HTMLCanvasElement, labels: string[], data: number[], color: string) {
    const { ctx, w, h } = this.setup(c);
    if (!ctx) return;
    const pd = { t: 16, r: 16, b: 36, l: 40 };
    const cw = w - pd.l - pd.r, ch = h - pd.t - pd.b;
    const max = Math.max(...data) || 1;
    const bw = Math.max(6, (cw / data.length) * 0.5);
    const step = cw / data.length;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = "#e5e7eb"; ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = pd.t + (ch / 4) * i;
      ctx.beginPath(); ctx.moveTo(pd.l, y); ctx.lineTo(pd.l + cw, y); ctx.stroke();
    }
    ctx.fillStyle = "#9ca3af"; ctx.font = "10px 'Nunito',sans-serif"; ctx.textAlign = "right";
    for (let i = 0; i <= 4; i++) ctx.fillText(Math.round(max * (4 - i) / 4).toString(), pd.l - 6, pd.t + (ch / 4) * i + 3);
    data.forEach((v, i) => {
      const bh = (v / max) * ch, x = pd.l + step * i + (step - bw) / 2, y = pd.t + ch - bh;
      const g = ctx.createLinearGradient(0, y, 0, y + bh);
      g.addColorStop(0, color + "dd"); g.addColorStop(1, color + "66");
      ctx.fillStyle = g;
      const rr = Math.min(4, bw / 2);
      ctx.beginPath();
      ctx.moveTo(x + rr, y); ctx.lineTo(x + bw - rr, y);
      ctx.quadraticCurveTo(x + bw, y, x + bw, y + rr);
      ctx.lineTo(x + bw, y + bh); ctx.lineTo(x, y + bh); ctx.lineTo(x, y + rr);
      ctx.quadraticCurveTo(x, y, x + rr, y); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#9ca3af"; ctx.textAlign = "center";
      if (labels.length <= 10 || i % 2 === 0) ctx.fillText(labels[i], x + bw / 2, h - pd.b + 16);
    });
  }

  drawDonut(c: HTMLCanvasElement, segs: any[]) {
    const sz = 150, r = DPR;
    c.width = sz * r; c.height = sz * r;
    c.style.width = sz + "px"; c.style.height = sz + "px";
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.scale(r, r);
    const cx = sz / 2, cy = sz / 2, outerR = 60, innerR = 38;
    let angle = -Math.PI / 2;
    const total = segs.reduce((a, b) => a + b.value, 0);
    segs.forEach(s => {
      const sl = (s.value / total) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(cx, cy, outerR, angle, angle + sl);
      ctx.arc(cx, cy, innerR, angle + sl, angle, true);
      ctx.closePath(); ctx.fillStyle = s.color; ctx.fill();
      angle += sl;
    });
    ctx.beginPath(); ctx.arc(cx, cy, innerR - 2, 0, Math.PI * 2); ctx.fillStyle = "white"; ctx.fill();
    const biggest = segs.reduce((a, b) => a.value > b.value ? a : b);
    const pct = Math.round(biggest.value / total * 100);
    this.donutCenterHtml = `<span class="dc-val">${pct}%</span><span class="dc-lbl">${biggest.label}</span>`;
    this.donutLegendHtml = segs.map(s =>
      `<div class="dl-row"><div class="dl-left"><div class="dl-dot" style="background:${s.color}"></div>${s.label}</div><div class="dl-pct">${Math.round(s.value / total * 100)}%</div></div>`
    ).join("");
  }

  buildTable(data: any) {
    const badge = (s: number) => {
      if (s >= 80) return '<span class="badge-status badge-excellent">Excellent</span>';
      if (s >= 65) return '<span class="badge-status badge-bien">Bien</span>';
      if (s >= 50) return '<span class="badge-status badge-moyen">Moyen</span>';
      return '<span class="badge-status badge-difficile">Difficile</span>';
    };
    const lvls = ["N1", "N1", "N1", "N2", "N2", "N2", "N2", "N3", "N3", "N1", "N2", "N3", "N2", "N3"];
    const durs = [8, 10, 8, 12, 10, 12, 15, 10, 12, 8, 10, 15, 12, 14];
    
    this.tableData = data.dates.map((d: string, i: number) => {
      const sc = data.scores[i], er = data.errors[i], tm = data.times[i];
      const sc_color = sc >= 70 ? "#16a34a" : sc >= 50 ? "#d97706" : "#dc2626";
      return {
        index: i + 1,
        date: d,
        niveau: lvls[i] || "N1",
        duree: durs[i] || 10,
        score: sc,
        scoreColor: sc_color,
        errors: er,
        time: tm,
        badge: badge(sc)
      };
    }).reverse();
  }
}
