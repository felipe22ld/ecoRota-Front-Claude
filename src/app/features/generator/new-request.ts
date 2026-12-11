import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, switchMap, of } from 'rxjs';
import { API_FEATURES, ApiService, errorMessage } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { compressImage } from '../../core/image';
import { MATERIALS, MATERIAL_LABEL, materialsText, MATERIAL_SHORT, PERIOD_LABEL, PICKUP_TYPE_LABEL, VOLUME_LABEL, WEEKDAYS, WEEKDAY_LABEL, longWhen, todayIso } from '../../core/labels';
import { MaterialType, PickupPeriod, PickupRequest, PickupType, PickupVolume, Weekday } from '../../core/models';
import { StatusBadgeComponent } from '../../shared/ui';

@Component({
  selector: 'app-new-request',
  imports: [ReactiveFormsModule, RouterLink, StatusBadgeComponent],
  templateUrl: './new-request.html',
  styles: `
    .narrow { max-width: 740px; margin: 0 auto; }
    .vol-card { text-align: left; background: #fff; border: 1px solid var(--eco-border); border-radius: .6rem; padding: 1rem 1.1rem; width: 100%;
      &.active { background: var(--eco-green-soft); border-color: var(--eco-green); } }
    .when-box { background: var(--eco-bg); border-radius: .6rem; padding: 1rem; }
    .photo-preview { width: 4.5rem; height: 4.5rem; object-fit: cover; border-radius: .5rem; }
  `,
})
export class NewRequestComponent {
  private fb = inject(FormBuilder);
  private api = inject(ApiService);
  private auth = inject(AuthService);

  protected readonly materials = MATERIALS;
  protected readonly materialShort = MATERIAL_SHORT;
  protected readonly materialLabel = MATERIAL_LABEL;
  protected readonly materialsText = materialsText;
  protected readonly volumeLabel = VOLUME_LABEL;
  protected readonly typeLabel = PICKUP_TYPE_LABEL;
  protected readonly periods: PickupPeriod[] = ['Morning', 'Afternoon', 'Evening'];
  protected readonly periodLabel = PERIOD_LABEL;
  protected readonly today = todayIso();
  protected readonly longWhen = longWhen;
  protected readonly weekdays = WEEKDAYS;
  protected readonly weekdayLabel = WEEKDAY_LABEL;
  protected readonly canUploadPhoto = API_FEATURES.photoUpload;
  /** Dias escolhidos na retirada fixa. */
  protected readonly selectedDays = signal<Weekday[]>([]);
  /** Materiais escolhidos (pode ser mais de um). */
  protected readonly selectedMaterials = signal<MaterialType[]>([]);

  protected readonly address = computed(() => this.auth.user()?.address ?? null);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly photo = signal<File | null>(null);
  protected readonly photoPreview = signal<string | null>(null);
  /** Comprimindo a foto escolhida. */
  protected readonly preparingPhoto = signal(false);
  /** A solicitação foi publicada, mas a foto não foi enviada. */
  protected readonly photoWarning = signal<string | null>(null);
  protected readonly created = signal<PickupRequest | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    otherMaterials: ['', Validators.maxLength(100)],
    volume: ['Low' as PickupVolume],
    notes: ['', Validators.maxLength(500)],
    pickupType: ['Single' as PickupType],
    pickupDate: [this.today, Validators.required],
    period: ['Morning' as PickupPeriod],
  });

  constructor() {
    // Atualiza o endereço do cadastro (pode ter mudado em outra sessão).
    this.api.me().subscribe({ next: u => this.auth.setUser(u) });
  }

  toggleMaterial(m: MaterialType): void {
    this.selectedMaterials.update(list => (list.includes(m) ? list.filter(x => x !== m) : [...list, m]));
  }

  set<K extends 'volume' | 'pickupType'>(key: K, value: (typeof this.form.value)[K]): void {
    this.form.controls[key].setValue(value as never);
  }

  /** Comprime a foto assim que é escolhida: o preview já mostra o que vai ser enviado. */
  async onPhoto(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    if (input.value !== undefined) input.value = ''; // permite escolher o mesmo arquivo de novo
    this.error.set(null);
    if (!file) { this.setPhoto(null); return; }
    if (file.size > 25 * 1024 * 1024) { this.error.set('A foto deve ter no máximo 25 MB.'); return; }

    this.preparingPhoto.set(true);
    try {
      this.setPhoto(await compressImage(file));
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : 'Não foi possível usar esta foto.');
    } finally {
      this.preparingPhoto.set(false);
    }
  }

  private setPhoto(file: File | null): void {
    this.photo.set(file);
    if (this.photoPreview()) URL.revokeObjectURL(this.photoPreview()!);
    this.photoPreview.set(file ? URL.createObjectURL(file) : null);
  }

  toggleDay(day: Weekday): void {
    this.selectedDays.update(list => (list.includes(day) ? list.filter(d => d !== day) : [...list, day]));
  }

  /** Validações que o formulário reativo não cobre (mesmas regras da API). */
  get extraInvalid(): boolean {
    const v = this.form.getRawValue();
    const materials = this.selectedMaterials();
    if (materials.length === 0) return true;
    if (materials.includes('Other') && !v.otherMaterials.trim()) return true;
    return v.pickupType === 'Recurring' ? this.selectedDays().length === 0 : !v.pickupDate;
  }

  removePhoto(): void {
    this.setPhoto(null);
  }

  submit(): void {
    if (this.form.invalid || this.extraInvalid || !this.address() || this.preparingPhoto()) { this.form.markAllAsTouched(); return; }
    const v = this.form.getRawValue();
    const recurring = v.pickupType === 'Recurring';

    this.loading.set(true);
    this.error.set(null);
    this.photoWarning.set(null);
    this.api.createPickup({
      materials: this.selectedMaterials(),
      otherMaterials: this.selectedMaterials().includes('Other') ? v.otherMaterials.trim() : null,
      volume: v.volume,
      notes: v.notes.trim() || null,
      pickupType: v.pickupType,
      pickupDate: recurring ? null : v.pickupDate,
      weekdays: recurring ? this.selectedDays() : [],
      period: v.period,
    }).pipe(
      // A solicitação já foi criada: se a foto falhar, avisa em vez de dar a publicação como erro.
      switchMap(req => {
        const photo = this.photo();
        if (!this.canUploadPhoto || !photo) return of(req);
        if (!req.photoSupported) {
          this.photoWarning.set('Sua solicitação foi publicada, mas a foto não foi enviada: o servidor ainda não aceita fotos.');
          return of(req);
        }
        return this.api.uploadPhoto(req.id, photo).pipe(
          catchError(err => {
            this.photoWarning.set(`Sua solicitação foi publicada, mas a foto não foi enviada: ${errorMessage(err)}`);
            return of(req);
          }),
        );
      }),
    ).subscribe({
      next: req => { this.loading.set(false); this.created.set(req); window.scrollTo({ top: 0 }); },
      error: err => { this.loading.set(false); this.error.set(errorMessage(err)); },
    });
  }

  newRequest(): void {
    this.created.set(null);
    this.photoWarning.set(null);
    this.removePhoto();
    this.selectedDays.set([]);
    this.selectedMaterials.set([]);
    this.form.reset({ otherMaterials: '', volume: 'Low', notes: '', pickupType: 'Single', pickupDate: this.today, period: 'Morning' });
  }
}
