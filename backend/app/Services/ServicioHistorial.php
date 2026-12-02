<?php

namespace App\Services;

use App\Models\Mascota;
use App\Models\Usuario;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class ServicioHistorial
{
    public const TIPOS = [
        'consultas' => ['consultas_veterinarias', 'fecha_consulta', 'motivo'],
        'vacunas' => ['vacunas', 'fecha_administracion', 'nombre'],
        'desparasitaciones' => ['desparasitaciones', 'fecha_aplicacion', 'producto'],
        'alergias' => ['alergias', 'fecha_deteccion', 'alergeno'],
        'pesos' => ['pesos', 'fecha_peso', 'peso_kg'],
        'otros' => ['otros', 'fecha_otros', 'comentario'],
        'archivos' => ['archivos_historial', 'fecha_archivo', 'nombre_archivo'],
    ];

    public function meta(string $tipo): array
    {
        abort_unless(isset(self::TIPOS[$tipo]), 404);
        return self::TIPOS[$tipo];
    }

    public function validar(string $tipo, array $entrada, Mascota $mascota): array
    {
        [, $fecha, $titulo] = $this->meta($tipo);
        $reglas = [$fecha => ($tipo === 'alergias' ? 'nullable' : 'required').'|date_format:Y-m-d|before_or_equal:'.CarbonImmutable::now($mascota->zona_horaria)->toDateString()];
        if ($tipo === 'archivos') {
            $reglas['comentario'] = 'nullable|string|max:5000';
            return Validator::make($entrada, $reglas)->validate();
        }
        if (!in_array($tipo, ['pesos', 'otros'], true)) $reglas['observaciones'] = 'nullable|string|max:5000';
        if ($tipo === 'pesos') {
            $reglas[$titulo] = 'required|numeric|decimal:0,3|min:0.001|max:9999999.999';
        } elseif ($tipo === 'otros') {
            $reglas[$titulo] = 'required|string|max:5000';
        } else {
            $reglas[$titulo] = 'required|string|max:'.($tipo === 'consultas' ? 500 : 150);
        }
        $reglas += match ($tipo) {
            'consultas' => ['clinica_veterinario' => 'nullable|string|max:200'],
            'vacunas' => ['clinica_veterinario' => 'nullable|string|max:200', 'numero_lote' => 'nullable|string|max:100', 'proxima_dosis_fecha' => 'nullable|date_format:Y-m-d|after:fecha_administracion'],
            'desparasitaciones' => ['tipo' => 'required|in:interna,externa,ambas', 'proxima_aplicacion_fecha' => 'nullable|date_format:Y-m-d|after:fecha_aplicacion'],
            'alergias' => ['tipo' => 'nullable|string|max:100', 'sintomas' => 'nullable|string|max:5000', 'gravedad' => 'nullable|in:leve,moderada,grave'],
            'pesos' => [],
            'otros', 'archivos' => [],
        };
        return Validator::make($entrada, $reglas)->validate();
    }

    public function listar(Mascota $mascota, Usuario $usuario, ServicioAcceso $acceso, ?string $filtro): array
    {
        if ($filtro) $this->meta($filtro);
        $filas = collect();
        foreach (self::TIPOS as $tipo => [$tabla, $fecha, $titulo]) {
            if ($filtro && $filtro !== $tipo) continue;
            $registros = DB::table($tabla.' as r')->join('usuarios as u', 'u.id', '=', 'r.creado_por_id')
                ->where('r.mascota_id', $mascota->id)->whereNull('r.eliminado_en')->select('r.*', 'u.nombre as autor')->get();
            foreach ($registros as $r) {
                $fila = (array) $r;
                unset($fila['ruta_archivo']);
                $filas->push([... $fila, 'clase' => $tipo, 'fecha' => $r->$fecha, 'titulo' => $tipo === 'pesos' ? $r->peso_kg.' kg' : $r->$titulo,
                    'puede_editar' => ServicioAcceso::permite($acceso->permiso($usuario, $mascota), 'editar')]);
            }
        }
        return $filas->sortByDesc(fn ($fila) => $fila['fecha'] ?? $fila['creado_en'])->values()->all();
    }
}
