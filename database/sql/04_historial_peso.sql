-- Actualización manual para instalaciones que ya tienen un esquema anterior a los registros de peso.
-- No ejecutar si se ha creado la base con 01_crear_esquema.sql actualizado.
BEGIN;
CREATE TABLE pesos (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    mascota_id bigint NOT NULL REFERENCES mascotas(id),
    peso_kg numeric(10,3) NOT NULL CHECK (peso_kg > 0),
    fecha_peso date NOT NULL,
    creado_por_id bigint NOT NULL REFERENCES usuarios(id),
    actualizado_por_id bigint REFERENCES usuarios(id), eliminado_por_id bigint REFERENCES usuarios(id),
    creado_en timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado_en timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP, eliminado_en timestamptz
);
CREATE INDEX pesos_cronologia ON pesos(mascota_id, fecha_peso);
CREATE TRIGGER fecha_peso_valida BEFORE INSERT OR UPDATE ON pesos FOR EACH ROW EXECUTE FUNCTION validar_fecha_sanitaria('fecha_peso');
CREATE TRIGGER actualizar_marca_pesos BEFORE UPDATE ON pesos FOR EACH ROW EXECUTE FUNCTION actualizar_marca_temporal();
COMMIT;
