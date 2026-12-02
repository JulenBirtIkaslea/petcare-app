<?php

namespace Tests\Unit;

use App\Models\Mascota;
use App\Services\ServicioHistorial;
use Carbon\CarbonImmutable;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class ServicioHistorialTest extends TestCase
{
    public function test_valida_peso_positivo_hasta_tres_decimales_y_fecha_local(): void
    {
        $mascota = new Mascota;
        $mascota->zona_horaria = 'Europe/Madrid';
        $fecha = CarbonImmutable::now('Europe/Madrid')->toDateString();

        $datos = (new ServicioHistorial)->validar('pesos', ['peso_kg' => '4.125', 'fecha_peso' => $fecha], $mascota);

        $this->assertSame('4.125', $datos['peso_kg']);
        $this->assertSame($fecha, $datos['fecha_peso']);
    }

    public function test_rechaza_peso_cero(): void
    {
        $this->expectException(ValidationException::class);
        $mascota = new Mascota;
        $mascota->zona_horaria = 'Europe/Madrid';

        (new ServicioHistorial)->validar('pesos', ['peso_kg' => '0', 'fecha_peso' => '2026-11-25'], $mascota);
    }

    public function test_rechaza_mas_de_tres_decimales(): void
    {
        $this->expectException(ValidationException::class);
        $mascota = new Mascota;
        $mascota->zona_horaria = 'Europe/Madrid';

        (new ServicioHistorial)->validar('pesos', ['peso_kg' => '4.1234', 'fecha_peso' => '2026-11-25'], $mascota);
    }

    public function test_valida_registro_otros_con_fecha_y_comentario(): void
    {
        $mascota = new Mascota;
        $mascota->zona_horaria = 'Europe/Madrid';
        $fecha = CarbonImmutable::now('Europe/Madrid')->toDateString();

        $datos = (new ServicioHistorial)->validar('otros', ['fecha_otros' => $fecha, 'comentario' => 'Control extraordinario'], $mascota);

        $this->assertSame($fecha, $datos['fecha_otros']);
        $this->assertSame('Control extraordinario', $datos['comentario']);
    }

    public function test_valida_archivo_con_fecha_y_comentario_opcional(): void
    {
        $mascota = new Mascota;
        $mascota->zona_horaria = 'Europe/Madrid';
        $fecha = CarbonImmutable::now('Europe/Madrid')->toDateString();

        $datos = (new ServicioHistorial)->validar('archivos', ['fecha_archivo' => $fecha], $mascota);

        $this->assertSame($fecha, $datos['fecha_archivo']);
        $this->assertArrayNotHasKey('comentario', $datos);
    }

    public function test_rechaza_fecha_futura_en_archivo(): void
    {
        $this->expectException(ValidationException::class);
        $mascota = new Mascota;
        $mascota->zona_horaria = 'Europe/Madrid';

        (new ServicioHistorial)->validar('archivos', ['fecha_archivo' => '2999-01-01'], $mascota);
    }
}
