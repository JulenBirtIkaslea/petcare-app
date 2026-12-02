import { camposHistorial, tiposHistorial } from './campos-historial';

describe('Registro de peso en el historial', () => {
  it('ofrece peso positivo y fecha con selector de calendario como campos obligatorios', () => {
    expect(tiposHistorial).toContainEqual({ valor: 'pesos', etiqueta: 'Peso' });
    const campos = camposHistorial('pesos');
    expect(campos).toHaveLength(2);
    expect(campos[0]).toMatchObject({ clave: 'peso_kg', etiqueta: 'Peso (kg)', tipo: 'number', requerido: true, min: 0.001, paso: 0.001 });
    expect(campos[1]).toMatchObject({ clave: 'fecha_peso', etiqueta: 'Fecha', tipo: 'date', requerido: true });
  });
});

describe('Registro de consulta en el historial', () => {
  it('no ofrece diagnóstico ni recomendaciones', () => {
    const campos = camposHistorial('consultas');
    expect(campos.map(campo => campo.clave)).not.toContain('diagnostico');
    expect(campos.map(campo => campo.clave)).not.toContain('recomendaciones');
  });
});

describe('Registro otros en el historial', () => {
  it('ofrece fecha y comentario obligatorios', () => {
    expect(tiposHistorial).toContainEqual({ valor: 'otros', etiqueta: 'Otros' });
    const campos = camposHistorial('otros');
    expect(campos).toHaveLength(2);
    expect(campos[0]).toMatchObject({ clave: 'fecha_otros', etiqueta: 'Fecha', tipo: 'date', requerido: true });
    expect(campos[1]).toMatchObject({ clave: 'comentario', etiqueta: 'Comentario', tipo: 'textarea', requerido: true, max: 5000 });
  });
});

describe('Adjunto en el historial', () => {
  it('incluye Archivos como tipo y deja comentario opcional junto a la fecha', () => {
    expect(tiposHistorial).toContainEqual({ valor: 'archivos', etiqueta: 'Archivos' });
    expect(camposHistorial('archivos')).toEqual([
      { clave: 'fecha_archivo', etiqueta: 'Fecha', tipo: 'date', requerido: true },
      { clave: 'comentario', etiqueta: 'Comentario', tipo: 'textarea', max: 5000 },
    ]);
  });
});
