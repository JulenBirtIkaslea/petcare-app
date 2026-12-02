import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { EstadoPaginaComponent } from '../../shared/components/estado-pagina.component';
import { PaginaApi } from '../../shared/components/pagina-api';
import { SelectorMascotaComponent } from '../../shared/components/selector-mascota.component';
import { RegistroSanitario, Tratamiento } from '../../shared/models/api';
import { FechaLocalizadaPipe } from '../../shared/pipes/fecha-localizada.pipe';
import { TraducirPipe } from '../../shared/pipes/traducir.pipe';

type Datos<T> = T[] | 'error' | null;
const prioridad: Record<string, number> = { grave: 3, moderada: 2, leve: 1 };

@Component({
  imports: [EstadoPaginaComponent, SelectorMascotaComponent, RouterLink, FechaLocalizadaPipe, TraducirPipe],
  templateUrl: './emergencia.component.html',
  styles: `
    .aviso-urgencia { border-left: 4px solid #a84235; background: #fff1ed; color: #732720; }
    .aviso-urgencia p { color: inherit; margin: 0; }
    .identificacion { margin-bottom: 18px; }
    .datos-emergencia { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 290px), 1fr)); gap: 16px; }
    section { min-width: 0; overflow-wrap: anywhere; }
    .registros { padding: 0; margin: 0; list-style: none; }
    .registros > li, .antecedente { border-top: 1px solid var(--borde); padding-top: 12px; margin-top: 12px; }
    .registros h3, .antecedente h3 { margin-bottom: 6px; }
    .registros p, .antecedente p { margin: 4px 0 0; }
    .gravedad { color: #842d25; }
  `,
})
export class EmergenciaComponent extends PaginaApi implements OnInit {
  private readonly ruta = inject(ActivatedRoute);
  private readonly destruccion = inject(DestroyRef);
  readonly mascotaConsultada = signal(0);
  readonly historial = signal<Datos<RegistroSanitario>>(null);
  readonly tratamientos = signal<Datos<Tratamiento>>(null);
  readonly falloParcial = computed(() => this.historial() === 'error' || this.tratamientos() === 'error');
  readonly alergias = computed(() => {
    const registros = this.historial();
    return Array.isArray(registros)
      ? registros.filter(r => r.clase === 'alergias').sort((a, b) => this.prioridad(b) - this.prioridad(a))
      : [];
  });
  readonly ultimaConsulta = computed(() => this.ultimoRegistro('consultas'));
  readonly ultimaVacuna = computed(() => this.ultimoRegistro('vacunas'));

  ngOnInit() {
    this.ruta.queryParamMap.pipe(takeUntilDestroyed(this.destruccion)).subscribe(parametros => {
      const id = parametros.get('mascota');
      if (id !== null) {
        const mascota = this.app.mascotas().find(m => String(m.id) === id);
        this.app.mascotaSeleccionada.set(mascota?.id ?? 0);
      }
      if (this.app.mascota()?.id !== this.mascotaConsultada()) this.cargar();
    });
  }

  seleccionar(id: number) {
    void this.router.navigate([], { relativeTo: this.ruta, queryParams: { mascota: id }, replaceUrl: true });
  }

  cargar() {
    const mascota = this.app.mascota();
    if (this.ocupado()) return;
    this.mascotaConsultada.set(mascota?.id ?? 0);
    this.historial.set(null);
    this.tratamientos.set(null);
    if (!mascota) return;
    const base = `mascotas/${mascota.id}`;
    void this.ejecutar(async () => {
      await Promise.all([
        this.leer(this.api.get<RegistroSanitario[]>(`${base}/historial`), datos => this.historial.set(datos)),
        this.leer(this.api.get<Tratamiento[]>(`${base}/tratamientos`), datos => this.tratamientos.set(
          datos === 'error' ? datos : datos.filter(t => t.estado === 'en_curso'),
        )),
      ]);
    }).then(() => {
      if (!this.destruccion.destroyed && this.app.mascota()?.id !== mascota.id) this.cargar();
    });
  }

  private async leer<T>(peticion: Promise<T[]>, guardar: (datos: T[] | 'error') => void) {
    let datos: T[] | 'error';
    try { datos = await peticion; }
    catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 401) throw error;
      datos = 'error';
    }
    guardar(datos);
  }

  texto(registro: RegistroSanitario, campo: string): string {
    const valor = registro[campo];
    return typeof valor === 'string' ? valor.trim() : '';
  }

  private prioridad(registro: RegistroSanitario): number {
    return prioridad[this.texto(registro, 'gravedad')] ?? 0;
  }

  private ultimoRegistro(clase: string): RegistroSanitario | undefined {
    const registros = this.historial();
    return Array.isArray(registros) ? registros.reduce<RegistroSanitario | undefined>((ultimo, r) =>
      r.clase === clase && r.fecha && (!ultimo?.fecha || r.fecha > ultimo.fecha) ? r : ultimo,
    undefined) : undefined;
  }
}
