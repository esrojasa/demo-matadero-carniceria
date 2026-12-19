# Requerimientos de la demo — Matadero + Carnicería

Alcance: solo la demo en React (datos ficticios, sin servidor). Objetivo: mostrar que un solo sistema reemplaza las planillas Excel que hoy se usan para faena, cuadraturas, ventas, cobros y balances.

Fuente: ~600 Excel y ~240 XLS de `G:\Users\USUARIO\Downloads` (2017–dic 2026). Del escritorio no salió nada útil: son proyectos ambientales y de software, sin relación con el negocio.

## 1. Qué hace hoy cada grupo de planillas

| Planilla (ejemplos) | Qué es | Frecuencia | Módulo que la reemplaza |
|---|---|---|---|
| `FAENA - AAAA-MM-DD.xlsx` (~400 copias, la última 03-12-2026) | Descarga diaria del sistema oficial: RUP origen, DIIO y FMA de cada animal | Diaria | Faena diaria |
| `INDUCAR FAENA (27).xlsx` | Libro maestro: una hoja por mes. Agrega abastero, peso, dientes, C/G, clase y categoría, con correlativo | Diaria | Faena diaria |
| `cuadratura matadero Inducar Junio17.xlsx`, `cuadratura mataderos inducar.xlsx` | Guías por planta (Cochrane y Bilbao) y por especie (corderos, vacuno, ovejas, U, cerdos), con kilos, contra el total facturado. La diferencia se calcula a mano | Mensual | Cuadratura mensual |
| `REPARTO SUBPRODUCTOS.xlsx`, `PATAS ABASTERO 1.xlsx` | Entrega de guata, patas, corazón, riñones, hígado, lengua, tripa gorda, pollo barriga y chunchules por abastero, con "recibí conforme". Las patas se cuentan contra animales faenados | Por faena | Abasteros y subproductos |
| `CARNE JULIO.xlsx` | Una hoja por despostada: guía, certificación, decomiso, pesos de paleta y pierna por pieza, descargadores, subproductos y promedio por animal | Por lote | Despostada y rendimiento |
| `listadoventas(1..33).xlsx`, `FACTURAS VyG.xlsx` | Ventas por factura (N°, cliente, total, responsable, hora). Cuadre del reporte del sistema contra el registro de ventas del SII, con columna "diferencia" | Diaria / mensual | Ventas y facturación |
| `listadoventasproductos.xlsx` | Ranking de productos vendidos por familia y cantidad | Mensual | Ventas y facturación |
| `listadopagos.xlsx` | Pagos por forma de pago (efectivo, boleta electrónica), cajero y fecha | Diaria | Caja y pagos |
| `LISTA MAYORISTA DESPACHO 2020 NETO.xlsx`, `cotizador.xls` | Lista de precios de proveedor de cecinas y cotizaciones | Ocasional | Proveedores y compras |
| `COBRO INDUCAR ... .xls` | Cobro semanal de inspección sanitaria: documento, monto, UF, interés por días de atraso | Semanal | Cobros por pagar |
| `Bce.Inducar`, `Bce.Matadero`, `BCE.2020` | Balance tributario anual (caja, clientes, proveedores, IVA, PPM, ventas, costo de venta, remuneraciones, arriendos) | Anual | Finanzas |
| `Consumos Matadero Inducar.xlsx`, `control de medidor`, `Control caudal pH y temperatura` | Electricidad mensual y mediciones de caudal, pH y temperatura exigidas al matadero | Mensual / horaria | Controles (opcional) |
| `INSUMOS (2).xlsx` | Insumos de sala con ingresos y retiros | Ocasional | Controles (opcional) |
| `Trazabilidad.xlsx`, `ExternoMovimientoAnimalDIIO.xlsx` | Listas de DIIO para cargar al sistema oficial | Ocasional | Faena diaria |

Hay dos entidades distintas: el **matadero** (presta el servicio de faena a abasteros) y la **carnicería** (vende al detalle y a restaurantes y minimarkets). Hoy los llevan en archivos separados.

## 2. Problemas que se ven en los archivos (lo que la demo debe mostrar resuelto)

- Más de 400 copias del mismo FAENA diario, con nombres como `... T140045.032` o `(26)`, `(27)`. No hay una fuente única.
- Datos sucios en el libro maestro: abastero vacío (23 animales en septiembre), categoría con espacios (`"C "`), C/G `22` en lugar de `2`, DIIO sin el prefijo `152`, fecha inválida `29/02/2025`.
- La cuadratura y la diferencia contra la factura se hacen a mano, mes a mes.
- Fórmulas rotas en la despostada (`#DIV/0!` en el promedio por cordero).
- Cuadre de facturas SII vs. sistema a mano, con diferencias de pocos pesos en casi todas las filas.
- Cobros con interés calculado a mano por días de atraso.
- Para saber cuánto se debe, cuánto entra y cuánto sale hay que abrir varios libros.

## 3. Volúmenes reales (para que los datos ficticios se vean creíbles)

- Faena de vacuno: 400–450 animales al mes, en 16–18 días de faena, con 19–23 abasteros distintos. Peso promedio ~260 kg por animal; en julio fueron 453 animales y 120.700 kg.
- Clases frecuentes: VQ, VAQ, NTO, VC, VV, VJ, NOV, TR, TORO. Categorías: V, U, N, C, O.
- Dientes: DLN, 2D, 4D, 6D, 8D. C/G: 1 a 3.
- Ventas de la carnicería: boletas y facturas diarias, con 5–10 clientes frecuentes (restaurantes, minimarkets) y ticket de 20 mil a 450 mil pesos.
- Patas: unas 3 por animal faenado.

## 4. Requerimientos de la demo

Prioridad: **A** imprescindible para la demo, **B** suma mucho, **C** si hay tiempo.

### Estructura general
- **A** Dos áreas con selector arriba: **Matadero** y **Carnicería**. Cada una con su resumen.
- **A** Un **Resumen general** que junte las dos: caja, entra/sale del mes, deuda a proveedores, cheques por cobrar, alertas.
- **A** Datos ficticios: nombres de clientes, abasteros, proveedores y trabajadores inventados, sin RUT reales.
- **A** Botón "Simular" que genere una faena o una venta y actualice todo al instante (ya existe para ventas).
- **B** Buscador global (por DIIO, guía, factura o cliente).

### Matadero
1. **Faena diaria** (A)
   - Lista del día con N°, correlativo, abastero, DIIO, FMA, RUP origen, peso, dientes, C/G, clase y categoría.
   - Botón "Importar FAENA del día" que simula cargar el archivo oficial, con los animales sin peso ni abastero.
   - Completar peso y abastero en línea, con totales del día (animales, kg, promedio).
   - Validaciones visibles: abastero faltante, DIIO duplicado o mal formado, C/G fuera de 1–3.
   - Vista mensual por hoja/mes: animales, kg, promedio, por abastero, por clase y por categoría.
2. **Abasteros** (A)
   - Ficha por abastero: animales y kg del mes, histórico, subproductos entregados, saldo por cobrar.
   - Ranking del mes (los ~20 abasteros).
3. **Subproductos** (B)
   - Reparto por abastero y faena: guata, patas, corazón, riñones, hígado, lengua, cabeza, tripa gorda, pollo barriga, chunchules.
   - Casilla "recibí conforme" y observaciones.
   - Patas vs. animales faenados, con alerta si no cuadra.
4. **Cuadratura mensual** (A)
   - Tabla por planta y guía: fecha, guía, corderos, vacuno, ovejas, U, cerdos, con cantidad y kilos.
   - Ingreso del N° y total de la factura: el sistema calcula la **diferencia** por especie y la marca en rojo si no es cero.
   - Exportar a Excel (simulado).
5. **Cobros de inspección** (B)
   - Documento, fecha de notificación, monto, UF, días de atraso, interés calculado automático y total por pagar.
6. **Controles del matadero** (C)
   - Consumo de electricidad mensual con gráfico.
   - Registro de caudal, pH y temperatura con el límite autorizado (6,5 m³/h) y alerta si se pasa.

### Carnicería
1. **Ventas** (A)
   - Registro de ventas con N° de documento, cliente, total, responsable y hora; tipo boleta o factura.
   - Resumen del día y del mes; ventas por cliente; ventas por responsable.
   - Ranking de productos por familia (carnes, cecinas, ofertas).
2. **Cuadre contra el SII** (B)
   - Dos columnas, "sistema" y "SII" por factura, con la diferencia. Marca las diferencias sobre un monto configurable.
3. **Caja y pagos** (A)
   - Pagos por forma de pago (efectivo, transferencia, cheque, tarjeta) y por cajero, con cierre de caja del día.
4. **Despostada y rendimiento** (B)
   - Por lote: animal, guía, certificación, decomiso, pesos de paleta y pierna, descargadores, subproductos.
   - Rendimiento por animal y promedio, sin errores de división por cero.
5. **Clientes por cobrar** (A)
   - Facturas pendientes por cliente, con antigüedad (corriente, 30, 60 o más días).

### Finanzas (las dos áreas)
- **A** Por pagar: facturas de proveedores con vencimiento, pago por transferencia o con cheque (ya existe).
- **A** Cheques: girados, por cobrar, cobrados, con fecha y alerta de caja (ya existe).
- **A** Caja y flujo: entra, sale, saldo y proyección a 30 días (ya existe).
- **B** Resultados del mes tipo balance simplificado: ventas, costo de venta, remuneraciones, arriendo, luz/agua/gas, insumos, comisiones, impuestos (IVA, PPM), con utilidad.
- **B** Proveedores y lista de precios: ver y comparar precios por kilo, con fecha de vigencia.
- **C** Comparar mes contra mes anterior.

## 5. Fuera de la demo

- Remuneraciones, liquidaciones de sueldo y comprobantes de feriado: contienen datos personales de trabajadores. Los dejo fuera de la demo y no los abrí.
- Trámites de rodeo y federación, estados de situación personales, rendiciones CORFO, certificados de capacitación y formularios de bienestar animal.
- PDF y Word (cerca de 770): no los leí.

## 6. Preguntas para confirmar con el cliente

1. ¿Qué significan exactamente las categorías **U, V, N, C, O** y la columna **C/G**? Lo supongo (U toro, V vaquilla, N novillo, C vaca, O ternero; C/G conformación o grasa), pero conviene confirmarlo.
2. ¿Matadero y carnicería se facturan por separado y hoy usan sistemas distintos para ventas y faena?
3. ¿La "U" de la cuadratura de 2017 es vacuno de otra categoría (toros)?
4. ¿Qué precio cobra el matadero por animal o por kilo faenado a cada abastero?
5. ¿Quieren ver primero la faena diaria o las finanzas? Define qué se muestra primero en la reunión.
