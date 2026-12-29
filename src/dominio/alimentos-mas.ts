import type { Alimento } from './tipos.ts'

/* Generado por tools/alimentos/basicos.py. No se edita a mano.
   Valores medios por 100 g. Frescos y cocinados: USDA FoodData Central, SR Legacy (dominio público). Preparados y envasados: mediana de productos de Open Food Facts (ODbL 1.0).
   id|nombre|grupo|kcal|proteína|hidratos|grasa|fibra|azúcares|saturadas|sal|medida|gramos de esa medida. Vacío es «sin dato». */
const TABLA = `muslo-pollo|Muslo de pollo sin piel|p|121|19.7|0|4.1|0||1.1|0.24||
muslo-pollo-piel|Muslo de pollo con piel|p|221|16.5|0.2|16.6|0||4.5|0.2||
alitas-crudas|Alitas de pollo|p|191|17.5|0|12.8|0||3.5|0.21|unidad|35
pollo-asado|Pollo asado|p|239|27.3|0|13.6|0||3.8|0.2|cuarto|200
pavo-picado|Carne picada de pavo|p|148|19.7|0|7.7|0||2|0.14||
solomillo-ternera|Solomillo de ternera|p|158|22.2|0|7.1|0||2.6|0.14|filete|150
entrecot|Entrecot de ternera|p|244|18.7|0|18.7|0||8.3|0.13|unidad|250
costillas-cerdo|Costillas de cerdo|p|277|15.5|0|23.4|0||7.5|0.2||
solomillo-cerdo|Solomillo de cerdo|p|109|20.9|0|2.2|0||0.7|0.13||
panceta|Panceta|g|518|9.3|0|53|0||19.3|0.08||
bacon|Beicon|p|289|15|1.3|25||1|9|2.2|loncha|15
cordero|Pierna de cordero|p|185|19|0|11.5|0||4.9|0.14||
pato|Pechuga de pato sin piel|p|123|19.9|0|4.2|0||1.3|0.14||
higado-pollo|Hígado de pollo|p|119|16.9|0.7|4.8|0||1.6|0.18||
higado-ternera|Hígado de ternera|p|135|20.4|3.9|3.6|0||1.2|0.17||
trucha|Trucha|p|141|19.9|0|6.2|0||1.4|0.13||
lubina|Lubina|p|97|18.4|0|2|0||0.5|0.17||
rape|Rape|p|76|14.5|0|1.5|0||0.3|0.04||
pez-espada|Pez espada|p|144|19.7|0|6.7|0||1.6|0.2||
rodaballo|Rodaballo|p|95|16.1|0|3|0||0.8|0.38||
caballa|Caballa|p|205|18.6|0|13.9|0||3.3|0.23||
atun-fresco|Atún fresco|p|144|23.3|0|4.9|0||1.3|0.1||
bonito|Atún claro fresco|p|109|24.4|0|0.5|0||0.2|0.11||
boquerones|Boquerones frescos|p|131|20.4|0|4.8|0||1.3|0.26||
sardina-fresca|Sardinas frescas|p|158|18|0|9|0||2|0.23||
salmon-ahumado|Salmón ahumado|p|207|22|0.5|13||0.5|2.4|2.9|loncha|20
trucha-ahumada|Trucha ahumada|p|189|21|0.5|11||0.5|2.5|3.21|loncha|20
bacalao-ahumado|Bacalao ahumado|p|93|21|0.3|0.7||0.7|0.2|3|loncha|20
pulpo|Pulpo cocido|p|87|19|0.5|0.8||0.3|0.3|0.8|ración|150
calamar|Calamar|p|92|15.6|3.1|1.4|0||0.4|0.11||
almejas|Almejas|p|86|14.7|3.6|1|0||0.2|1.5||
berberechos|Berberechos al natural|p|66|13|4.3|0.8||0|0.2|1.5|lata|63
mejillones-escabeche|Mejillones en escabeche|p|184|18|3.1|11||0|1.7|1.3|lata|69
anchoas|Anchoas en aceite|p|203|26.7|0.5|10.3||0|1.8|11.8|filete|4
boquerones-vinagre|Boquerones en vinagre|p|179|20.4|0.9|9.8||0.5|1.8|2.08||
caballa-lata|Caballa en aceite|p|208|24.2|0.1|12||0|2.3|1|lata|85
caballa-tomate|Caballa en tomate|p|158|17.9|2.2|8.9||0.9|1.9|0.98|lata|85
sardinas-tomate|Sardinas en tomate|p|183|17|1.1|12||0.5|2.7|1|lata|115
salmon-lata|Salmón al natural en lata|p|148|20.8|0|8.1||0|1.2|1|lata|110
ventresca|Ventresca de atún en aceite|p|230|24.9|0|14||0|2.5|1.2|lata|80
gulas|Gulas|p|176|9.2|7.8|10||1.6|1.4|2||
palitos-cangrejo|Palitos de cangrejo|p|114|7.5|11.4|3.4||2.6|0.4|1.8|palito|16
varitas-merluza|Varitas de merluza|p|193|11|21|7.4||1.8|0.9|0.81|varita|28
chorizo|Chorizo|p|429|24|1.7|36||0.8|14|3.2|loncha|8
salchichon|Salchichón|p|420|25.5|2.5|34.7||1.5|13|3.5|loncha|6
fuet|Fuet|p|436|27.5|3.1|34.3||2.2|13|3.8|rodaja|5
salami|Salami|p|440|16|3|39||2|15|3.6|loncha|8
mortadela|Mortadela|p|254|11|5.5|21||0.8|7.8|2.15|loncha|20
sobrasada|Sobrasada|g|590|9.3|2.4|60||0.9|21.6|2.3|cucharada|20
cecina|Cecina|p|212|35|0.8|7||0.8|2.7|4.43|loncha|8
jamon-iberico|Jamón ibérico|p|331|31.5|0.5|22||0.5|8|3.9|loncha|10
paleta|Paleta curada|p|338|29|0.5|24.8||0.5|8.6|4.4|loncha|10
pollo-loncheado|Pechuga de pollo en lonchas|p|97|19.7|1|1.5||0.8|0.6|1.9|loncha|20
morcilla|Morcilla|p|250|6.7|15.8|17.4||1.8|6.9|1.3|unidad|100
butifarra|Butifarra|p|222|15.7|1.8|18||0.5|6|1.8|unidad|120
longaniza|Longaniza|p|249|16|2|19.5||0.8|7.4|2.25|unidad|100
salchichas|Salchichas tipo Frankfurt|p|239|13|2.6|18.7||0.7|6.8|1.97|unidad|40
salchichas-pavo|Salchichas de pavo o pollo|p|179|13.2|2|12||0.5|3.8|2|unidad|40
salchichas-frescas|Salchichas frescas de pollo|p|161|16|1.8|10.2||0.5|3.8|1.73|unidad|40
pate|Paté de cerdo|g|309|10.1|3|27.3||0.9|10|1.7|cucharada|20
pate-atun|Paté de atún|p|215|11|4.5|16.3||1|2.1|1.38|cucharada|20
lacon|Lacón cocido|p|129|18.5|0.6|5||0.5|1.9|2.3|loncha|25
albondigas|Albóndigas de carne|p|158|12|7.5|9||0.9|3|1.3|unidad|30
albondigas-salsa|Albóndigas en salsa|o|157|8.5|7.7|9.5||2.3|2.8|1.1|ración|250
seitan|Seitán|p|125|20.5|5.6|1.8|2|0.5|0.5|0.98||
hamburguesa-vegetal|Hamburguesa vegetal|p|196|11.5|15.5|8.8||1.9|1.3|1.2|unidad|100
hamburguesa-pavo|Hamburguesa de pavo sin pan|p|129|16.9|2.7|5.4||0.5|1.8|1.69|unidad|90
edamame|Edamame|p|130|12|7.6|5|5.2|2|0.5|0.02||
falafel|Falafel|o|221|8.2|22|8.8|4.7|2|1|1.27|unidad|20
tofu-ahumado|Tofu ahumado|p|158|16.6|1.5|8.6|1|0.5|1.4|0.57||
huevo-frito|Huevo frito|p|196|13.6|0.8|14.8|0||4.3|0.52|huevo|50
huevo-cocido|Huevo cocido|p|155|12.6|1.1|10.6|0||3.3|0.31|huevo|50
yema|Yema de huevo|g|322|15.9|3.6|26.5|0||9.6|0.12|yema|17
arroz-cocido|Arroz blanco ya cocido|h|130|2.7|27.8|0.3|0.4||0.1|0|plato|200
arroz-basmati|Arroz basmati|h|350|7.6|77|0.9|1.3|0.1|0.2|0||
arroz-vaso|Arroz de vasito para microondas|h|159|3.7|30|2.4|1.2|0.3|0.3|0.4|vasito|125
quinoa-vaso|Quinoa cocida de vasito|h|120|4.4|20|1.9|2.8|0.7|0.3|0.3|vasito|125
pasta-cocida|Pasta ya cocida|h|158|5.8|29.1|0.9|1.8||0.2|0|plato|200
pasta-integral|Pasta integral|h|347|12|66|2|8|3.1|0.5|0.03||
pasta-lentejas|Pasta de lentejas|h|342|23|53|1.9|5.1|1.5|0.4|0.02||
pasta-garbanzos|Pasta de garbanzos|h|348|20|50|5.7||2.4|0.8|0.05||
pasta-rellena|Pasta fresca rellena|h|271|10|38|7.8||3.2|3|1.1|plato|200
fideos-arroz|Fideos de arroz|h|352|6.4|79|1||0.4|0.4|0.1||
fideos-instantaneos|Fideos instantáneos|h|458|9.1|61.2|20||2.4|2.5|3|paquete|85
patata-cocida|Patata cocida|h|86|1.7|18.2|0.1|1.8||0|0.01|unidad|150
patata-asada|Patata asada|h|93|2.5|18.9|0.1|2.2||0|0.03|unidad|180
pure-patata|Puré de patata|h|113|1.9|15.3|4.2|1.5||2.6|0.79|ración|200
patatas-congeladas|Patatas para freír congeladas|h|140|2.4|22|4|2.6|0.5|0.6|0.09||
patatas-gajo|Patatas gajo|h|140|2.5|20.8|4.5|2.3|0.5|0.5|0.77||
yuca|Yuca|h|160|1.4|36.3|0.3|1.8||0.1|0.04||
bulgur|Bulgur|h|342|11.9|64.2|1.4|8.2|0.9|0.2|0.04||
mijo|Mijo|h|377|11|69.3|4.2||0.2|0.7|0.01||
trigo-sarraceno|Trigo sarraceno|h|346|13|71|3.4||0.9|0.7|0||
polenta|Polenta|h|350|7.2|74|1.5||0.9|0.2|0.01||
harina-trigo|Harina de trigo|h|348|10|71|1.5|3.8|1.6|0.3|0.02|cucharada|10
harina-integral|Harina integral|h|344|12|63.3|2.4||1.3|0.4|0.01|cucharada|10
harina-avena|Harina de avena|h|369|12.6|60.7|7||1|1.3|0.02|cazo|30
harina-avena-sabor|Harina de avena con sabor|h|369|12.3|61.8|6.8||1|1.2|0.02|cazo|30
harina-almendra|Harina de almendra|g|615|21.4|8.7|53.6||3.8|4.3|0.05|cucharada|10
maicena|Harina de maíz fina|h|350|0.4|86.5|0.1||0|0|0.02|cucharada|10
pan-centeno|Pan de centeno|h|244|8|44|2.7||3.2|0.4|1.1|rebanada|50
pan-hamburguesa|Pan de hamburguesa|h|281|9.4|48|5||5.2|0.9|1.2|unidad|60
pan-perrito|Pan de perrito|h|278|9.1|48.5|4.4||5.6|0.9|1.2|unidad|50
pan-pita|Pan de pita|h|293|8.4|49.1|3.3|2.7|5.7|0.6|0.9|unidad|60
pan-tostado|Pan tostado|h|388|13|68|6.4|6.6|4.6|0.8|1.22|tostada|10
biscotes|Biscotes|h|391|12|69|6.1|6.1|5|0.8|1.1|biscote|9
picos|Picos o regañás|h|385|11|75|3.2||2|0.6|2|puñado|20
colines|Colines|h|389|11|71.7|3.9||1.9|0.8|1.9|unidad|5
fajitas-integrales|Tortilla de trigo integral|h|292|9.2|43.2|7.3|8.1|1.9|1.5|1.04|tortilla|60
tortilla-maiz|Tortilla de maíz|h|226|4.7|43|2.3|6.4|0.9|0.4|0.98|tortilla|25
tortitas-maiz|Tortitas de maíz|h|383|7|83|2|2.7|0.5|0.3|0.88|tortita|8
tortitas-chocolate|Tortitas de arroz con chocolate|h|475|6.8|65|19.9|4.1|26|12|0.16|tortita|15
masa-pizza|Masa de pizza|h|276|7.8|47|5.1||1.8|0.7|1.58|base|230
hojaldre|Masa de hojaldre|h|395|5.9|38|21.9||2.5|10.7|0.94||
granola|Granola|h|434|10.4|56|17|8.3|16|3.5|0.21|ración|40
cereales-chocolate|Cereales de chocolate|h|418|7|67|13|5|27|5.1|0.41|bol|30
cereales-miel|Cereales con miel|h|379|8.6|78.8|2||24|0.4|0.1|bol|30
cereales-integrales|Cereales integrales|h|374|9.4|76|2.1|6.2|14.7|0.5|0.88|bol|30
salvado-avena|Salvado de avena|h|360|13.2|49.5|7.5||1.6|1.4|0.05|cucharada|10
salvado-trigo|Salvado de trigo|h|380|11|60|5.3||2|0.9|1|cucharada|5
gachas|Gachas instantáneas de avena|h|370|25.3|46.3|6.3|7.6|3.7|1.5|0.16||
habas|Habas|v|71|5.7|8.4|0.5|5.6|1.1|0.1|0.38||
soja-germinada|Brotes de soja|v|21|1.5|3.6|0.2||1.7|0.1|0.9||
hummus|Hummus|o|266|6.3|12|19.4|5.3|0.9|2.2|1|cucharada|25
guacamole|Guacamole|g|151|1.7|4.5|13.7|3.5|1.3|2.7|1|cucharada|25
frijoles|Frijoles refritos|h|103|5.5|13.8|1.5|3.5|0.6|0.1|0.8||
garbanzos-secos|Garbanzos secos|h|354|20.5|47.8|6||5.2|0.6|0.03||
lentejas-secas|Lentejas secas|h|338|24.6|52|1.7|11.2|2|0.3|0.01||
lechuga|Lechuga|v|15|1.4|1.6|0.1|1.3||0|0.07||
rucula|Rúcula|v|25|2.6|2|0.7|1.6||0.1|0.07||
canonigos|Canónigos|v|21|2|3.6|0.4|0|||0.01||
ensalada-bolsa|Mezcla de ensalada|v|21|1.4|1.9|0.3|2.1|0.9|0.1|0.1|bolsa|150
espinaca-cocida|Espinacas cocidas|v|23|3|1.4|0.3|2.4||0|0.17||
acelgas|Acelgas|v|19|1.8|2.1|0.2|1.6||0|0.53||
col|Repollo|v|25|1.3|3.3|0.1|2.5||0|0.04||
lombarda|Lombarda cocida|v|29|1.5|4.3|0.1|2.6||0|0.34||
kale|Kale|v|35|2.9|0.3|1.5|4.1||0.2|0.13||
coliflor|Coliflor cocida|v|23|1.8|1.8|0.5|2.3||0.1|0.04||
coles-bruselas|Coles de Bruselas cocidas|v|36|2.5|4.5|0.5|2.6||0.1|0.05||
esparragos|Espárragos verdes|v|20|2.2|1.8|0.1|2.1||0|0.01||
esparragos-blancos|Espárragos blancos en conserva|v|18|1.3|2.3|0.3||1.1|0|0.74|unidad|20
alcachofas|Alcachofas|v|47|3.3|5.1|0.1|5.4||0|0.23|unidad|80
alcachofas-bote|Corazones de alcachofa en conserva|v|35|1.9|5|0.3||1.1|0|0.8||
berenjena|Berenjena cocida|v|35|0.8|6.2|0.2|2.5||0|0||
puerro|Puerro|v|61|1.5|12.3|0.3|1.8||0|0.05||
ajo|Ajo|v|111|5.3|18.6|0.2|5.8|1.2|0|0.02|diente|4
apio|Apio|v|18|0.8|2.4|0.2|1.6||0|0.23|rama|40
remolacha|Remolacha cocida|v|35|1|6.6|0.2|1.6|5.5|0.1|0.82||
calabaza|Calabaza|v|26|1|6|0.1|0.5||0.1|0||
rabanos|Rábanos|v|16|0.7|1.8|0.1|1.6||0|0.1||
nabo|Nabo|v|28|0.9|4.6|0.1|1.8||0|0.17||
setas|Setas|v|33|3.3|3.8|0.4|2.3||0.1|0.04||
pimientos-asados|Pimientos asados|v|35|1.2|6.5|0.5||4.7|0|0.69||
pimientos-padron|Pimientos de Padrón|v|20|0.9|2.9|0.2|1.7||0.1|0.01||
pisto|Pisto|v|78|1.4|8.2|3.7||4.9|0.6|0.8|ración|200
menestra|Menestra de verduras|v|36|2|4.8|0.3||1.9|0.1|0.6||
salteado-verduras|Salteado de verduras|v|46|2|5.7|0.6|2.3|2.8|0.1|0.05||
parrillada|Parrillada de verduras|v|67|2.2|9.2|1.4|1.9|3.2|0.1|0.21||
judias-cocidas|Judías verdes en conserva|v|20|1|3|0.2||1|0|0.65||
chucrut|Chucrut|v|24|1.2|3|0.3|2.7|1.2|0.1|1.3||
kimchi|Kimchi|v|32|1.4|4.1|0.2||1.4|0|0.8||
pepinillos|Pepinillos|v|19|1.2|2.5|0.3||0.5|0.1|2|unidad|10
tomate-cherry|Tomate cherry|v|18|0.9|2.7|0.2|1.2||0|0.01|unidad|12
tomate-seco|Tomates secos en aceite|v|199|3.4|13.2|11.3||6.3|1.3|2.6||
crema-verduras|Crema de verduras|v|43|0.9|4.5|2.1||1.5|0.3|0.68|bol|250
crema-calabaza|Crema de calabaza|v|41|0.8|4.4|1.8|1.1|2|0.4|0.67|bol|250
sopa-pollo|Sopa de pollo con fideos|o|24|0.9|4.8|0.1|0.2|0.1|0|0.76|bol|250
caldo-pollo|Caldo de pollo|o|7|0.6|0.5|0.5|0.1|0.1|0.1|0.8|taza|250
caldo-verduras|Caldo de verduras|o|6|0.2|0.7|0.2||0.1|0|0.8|taza|250
limon|Limón|f|29|1.1|6.5|0.3|2.8||0|0.01|unidad|100
lima|Lima|f|30|0.7|7.7|0.2|2.8||0|0.01|unidad|65
pomelo|Pomelo|f|42|0.8|9.1|0.1|1.6||0|0|medio|120
cerezas|Cerezas|f|63|1.1|13.9|0.2|2.1||0|0|unidad|8
ciruela|Ciruela|f|46|0.7|10|0.3|1.4||0|0|unidad|65
albaricoque|Albaricoque|f|48|1.4|9.1|0.4|2||0|0|unidad|35
nectarina|Nectarina|f|44|1.1|8.9|0.3|1.7||0|0|unidad|140
higos|Higos|f|74|0.8|16.3|0.3|2.9||0.1|0|unidad|50
granada|Granada|f|83|1.7|14.7|1.2|4||0.1|0.01|media|90
papaya|Papaya|f|43|0.5|9.1|0.3|1.7||0.1|0.02||
caqui|Caqui|f|70|0.6|15|0.2|3.6||0|0|unidad|170
chirimoya|Chirimoya|f|75|1.6|14.7|0.7|3||0.2|0.02|unidad|200
nispero|Níspero|f|47|0.4|10.4|0.2|1.7||0|0|unidad|20
arandanos|Arándanos|f|51|0.4|9.5|0.6|2.7||0.1|0|puñado|40
frambuesas|Frambuesas|f|56|1.1|8.2|0.8|4.3||0.1|0.01|puñado|40
moras|Moras|f|43|1.4|4.3|0.5|5.3||0|0||
maracuya|Maracuyá|f|74|1.3|13.2|0.4|5.3||0|0.04|unidad|18
coco|Coco fresco|g|354|3.3|6.2|33.5|9||29.7|0.05|trozo|30
coco-rallado|Coco rallado|g|669|6.9|8.1|65||7.3|57|0.08|cucharada|8
lichi|Lichi|f|66|0.8|15.2|0.4|1.3||0.1|0|unidad|10
pasas|Pasas|f|306|2.8|71.9|0.5||62.5|0.1|0.03|puñado|30
orejones|Orejones|f|260|3|62.6|0.5||53|0|0.01|unidad|8
ciruelas-pasas|Ciruelas pasas|f|240|2.2|49|0.6||38|0.1|0.01|unidad|9
higos-secos|Higos secos|f|277|3.2|60.8|0.9||53.5|0.2|0.01|unidad|18
arandanos-secos|Arándanos secos|f|348|0.3|82|0.9||68.4|0.1|0.01|puñado|25
compota-manzana|Compota de manzana|f|62|0.3|14|0.2|1.3|11.2|0|0|tarrina|100
pina-lata|Piña en su jugo|f|56|0.4|13|0.1||12|0|0|rodaja|35
melocoton-almibar|Melocotón en almíbar|f|64|0.4|15|0.1||14|0|0|mitad|60
macedonia|Macedonia|f|65|0.5|15|0.2||13|0|0.01||
avellanas|Avellanas|g|686|15|10.2|63||3.7|5|0|puñado|25
macadamia|Nueces de macadamia|g|718|7.8|5.4|76.1|8||11.9|0.01|puñado|25
pecanas|Nueces pecanas|g|691|9.2|4.3|72|9.6||6.2|0|puñado|25
nuez-brasil|Nueces de Brasil|g|659|14.3|4.2|67.1|7.5||16.1|0.01|unidad|5
pinones|Piñones|g|673|13.7|9.4|68.4|3.7||4.9|0.01|cucharada|10
mix-frutos-secos|Mezcla de frutos secos|g|528|15.7|34|35||6.4|5|0.51|puñado|30
almendras-tostadas|Almendras tostadas con sal|g|625|22|7|55||3.8|4.7|0.85|puñado|30
cacahuetes-fritos|Cacahuetes fritos con sal|g|617|26|11.7|50||4.2|8.4|0.8|puñado|30
pipas|Pipas de girasol|g|592|20.8|11|49||2.7|5.3|1.52|puñado|25
pipas-calabaza|Pipas de calabaza|g|560|28.4|13.5|45.5|6|1.7|7.3|0.4|cucharada|10
semillas-lino|Semillas de lino|g|504|18.8|12.5|38.4||1.6|3.7|0.1|cucharada|10
sesamo|Sésamo|g|573|17.7|23.4|49.7||0.3|7|0.03|cucharada|9
semillas-girasol|Semillas de girasol|g|584|22.5|13|49||2.6|5.3|0.02|cucharada|10
tahini|Tahini|g|630|20.4|9.1|56||0.5|8.3|0.1|cucharada|15
crema-almendra|Crema de almendra|g|539|18|30.2|39|6.3|4.9|4|0.02|cucharada|15
crema-anacardo|Crema de anacardos|g|595|18.2|26.9|46.3|3.3|5.9|8.8|0.03|cucharada|15
aceite-girasol|Aceite de girasol|g|900|0|0|100||0|10.1|0|cucharada|10
aceite-coco|Aceite de coco|g|900|0|0|100||0|91|0|cucharada|10
margarina|Margarina|g|540|0.5|0.5|60||0.5|17|0.4|cucharadita|7
manteca|Manteca de cerdo|g|896|0.2|0.1|99||0.1|39|0.1|cucharada|12
nata-montar|Nata para montar|g|336|2|3|35||3|23.7|0.1|cucharada|15
nata-cocinar|Nata para cocinar|g|188|2.5|4.4|18||3.8|12|0.1|cucharada|15
leche-coco|Leche de coco para cocinar|g|166|1.3|2.5|17||1.8|15.1|0.05|cucharada|15
leche-sin-lactosa|Leche semidesnatada sin lactosa|l|46|3.1|4.7|1.6||4.7|1|0.13|vaso|250
leche-proteinas|Leche con más proteína|l|57|6|4.9|1|0|4.9|0.7|0.16|vaso|250
leche-condensada|Leche condensada|l|322|7.4|55|8||55|5.4|0.29|cucharada|20
leche-evaporada|Leche evaporada|l|117|6.3|9.8|6||9.8|3.9|0.26|cucharada|15
leche-cabra|Leche de cabra|l|73|3.5|4.5|4.6||4.3|2.6|0.1|vaso|250
bebida-almendra|Bebida de almendra|l|29|0.7|3|1.9|0.4|2.5|0.2|0.12|vaso|250
bebida-almendra-sin|Bebida de almendra sin azúcar|l|21|0.6|0.3|1.7|0.3|0.1|0.2|0.14|vaso|250
bebida-arroz|Bebida de arroz|l|54|0.4|11|1.1|0.1|5.6|0.1|0.09|vaso|250
bebida-coco|Bebida de coco|l|50|0.3|9|1.3||5.8|1|0.1|vaso|250
batido-chocolate|Batido de chocolate|l|66|3|11|1.2||10.5|0.7|0.14|unidad|200
batido-proteinas|Batido de proteínas listo para beber|l|58|9.2|4.3|0.5||4.3|0.2|0.11|botella|330
yogur-desnatado|Yogur desnatado natural|l|39|4.1|5.1|0.2||5.1|0.1|0.15|yogur|125
yogur-azucarado|Yogur natural azucarado|l|86|3.1|11.6|2.4||11.4|1.6|0.1|yogur|125
yogur-sabores|Yogur de sabores|l|82|3.4|11.9|2||11.4|1.3|0.11|yogur|125
yogur-frutas|Yogur con trozos de fruta|l|83|3.8|12.4|1.8||12|1.1|0.13|yogur|125
yogur-liquido|Yogur líquido|l|66|2.8|11.4|1||11|0.7|0.11|botella|180
yogur-soja|Yogur de soja|l|79|3.6|11.8|2.1|0.8|10.8|0.4|0.1|yogur|125
kefir|Kéfir|l|64|3.4|4.4|3.4||3.9|2.2|0.1|vaso|200
skyr|Skyr natural|l|57|9.7|3.5|0.3||3.5|0.1|0.1|tarrina|150
skyr-sabores|Skyr de sabores|l|74|8|8.7|0.2||8|0.1|0.13|tarrina|150
cuajada|Cuajada|l|95|4.8|6.4|5.5||4.7|3.7|0.18|unidad|125
leche-fermentada|Leche fermentada para beber|l|68|2.8|10.6|1.4||10.2|0.9|0.1|botellita|100
natillas|Natillas|l|125|3.1|19.5|3.1||15|1.9|0.15|unidad|125
natillas-proteinas|Natillas o pudin de proteínas|l|82|10|7.6|1.6|0|4.5|1|0.2|unidad|200
arroz-leche|Arroz con leche|l|137|3.1|23.3|3.5||14.8|2.1|0.11|unidad|130
mousse-chocolate|Mousse de chocolate|l|179|4.5|20|8.2|1.6|18.3|5.3|0.16|unidad|60
petit|Petit suisse|l|98|5.9|12.2|2.7||11.3|1.8|0.1|unidad|55
gelatina|Gelatina|o|64|1.5|14|0||13.1|0|0.11|unidad|100
gelatina-0|Gelatina sin azúcar|o|9|1.8|0.7|0|0|0|0|0.11|unidad|100
queso-fresco|Queso fresco de Burgos|l|205|12.7|3|15.8||2.6|9.9|0.8|tarrina|75
queso-fresco-0|Queso fresco desnatado|l|66|12|3.8|0.4||3.6|0.2|0.81|tarrina|75
queso-cottage|Queso cottage|l|90|12|2.8|3.5|0|2|2.1|0.8|tarrina|200
queso-crema|Queso crema para untar|l|246|6.7|3.3|22||2.9|14.7|1|cucharada|20
queso-crema-light|Queso crema ligero|l|156|8.2|3.6|12||3.6|7.7|0.93|cucharada|20
queso-semicurado|Queso semicurado|l|398|23.5|1.4|33||0.5|22.4|1.6|cuña|30
queso-tierno|Queso tierno|l|367|22|1|31||0.5|21|1.5|cuña|30
queso-manchego|Queso manchego|l|437|24.8|1|37||0.5|24.5|1.7|cuña|30
queso-cabra|Rulo de cabra|l|314|16|2|26||1|18|1.2|rodaja|20
queso-azul|Queso azul|l|332|19.4|1.1|28||0.5|18.9|2.5|trozo|25
queso-brie|Queso brie|l|351|17|1|32||0.6|22|1.4|trozo|30
queso-camembert|Queso camembert|l|302|19|1|23||0.5|15|1.4|trozo|30
queso-feta|Queso feta|l|271|16.3|0.9|22||0.5|15.2|2.2|trozo|30
queso-parmesano|Parmesano|l|398|32|0|29||0|18|1.5|cucharada|10
queso-emmental|Queso emmental|l|369|27|0.2|29||0.1|19|1|loncha|20
queso-gouda|Queso gouda|l|364|24|0|29.9||0|20|1.9|loncha|20
queso-cheddar|Queso cheddar|l|406|25|0.5|32||0.1|21.7|1.8|loncha|20
queso-havarti|Queso havarti|l|399|20|0.5|35||0.5|23|1.7|loncha|20
queso-rallado|Queso rallado para fundir|l|337|24|2|26||0.2|17.1|1.7|puñado|30
queso-ricotta|Ricotta|l|147|8.5|3.3|11||2.5|7.7|0.37|cucharada|30
queso-mascarpone|Mascarpone|l|368|4.1|4.6|35.5||3.5|25|0.11|cucharada|30
burrata|Burrata|l|243|11|1.5|21||1.2|14.4|0.55|unidad|125
mozzarella-light|Mozzarella ligera|l|165|17.5|1.2|10.2||0.8|7.5|1|bola|125
quesitos|Quesitos|l|212|11|4.3|17||4.1|10.4|1.8|quesito|16
quesitos-light|Quesitos ligeros|l|151|11.5|5.5|9||5.5|6|2.3|quesito|16
halloumi|Halloumi|l|317|22.1|2.3|24||2|15.8|2.7|loncha|30
provolone|Provolone|l|338|23.5|0.5|27||0|18|1.6|loncha|25
fabada|Fabada|o|146|6.2|11|8.6||0.8|3.1|0.95|plato|400
callos|Callos|o|147|14.5|2|8.4||0.5|3|1.05|plato|250
judias-guiso|Judías guisadas con chorizo|o|104|5.4|11.5|3.4||0.9|1.2|0.9|plato|400
potaje|Potaje de garbanzos|o|88|4.5|9.3|2.9|3|0.9|0.4|0.7|plato|400
lentejas-verduras|Lentejas con verduras|o|76|4.4|9.1|1.9|2.7|1.2|0.4|0.7|plato|350
estofado-ternera|Estofado de ternera|o|114|11.1|4.2|5.3||1.4|1.5|0.88|plato|350
carrilleras|Carrilleras en salsa|o|153|12|5|7.8||1.5|2.4|0.9|ración|250
pollo-chilindron|Pollo en salsa|o|103|18|1.6|2.1||0.5|0.6|1.3|ración|250
pollo-curry|Pollo al curry con arroz|o|145|8.2|15|5.1||1.6|1.5|1.12|plato|350
pollo-empanado|Filete de pollo empanado|o|161|15.2|14|5.5||0.8|0.8|1.16|filete|120
san-jacobo|San Jacobo|o|186|8.2|21.8|5.7||2|2.2|1.8|unidad|90
flamenquin|Flamenquín|o|166|12|17|5.4||1.2|2.1|1.6|unidad|120
canelones|Canelones de carne|o|156|7.8|13|7.8||1.9|3.1|0.85|ración|300
canelones-atun|Canelones de atún|o|135|6.1|14|6.7|0.7|2.8|1.3|0.78|ración|300
lasana-verduras|Lasaña de verduras|o|132|4.7|13|6.1||2.8|1.8|0.81|ración|350
lasana-atun|Lasaña de atún|o|136|7|13.1|6.4||2.9|2|0.81|ración|350
fideua|Fideuá|o|173|7.4|24|4.5||1.5|0.7|1|plato|350
arroz-negro|Arroz negro|o|173|5.4|22.8|5.5||0.7|0.9|1.22|plato|300
risotto|Risotto de setas|o|128|3.4|18.9|4||0.8|1.6|0.9|plato|300
ensalada-pasta|Ensalada de pasta|o|156|6.4|17|7.2|1.7|2.3|1.5|0.65|unidad|300
ensalada-cesar|Ensalada César|o|167|8.4|9.4|10|1.9|2.1|3|1|unidad|250
ensalada-quinoa|Ensalada de quinoa|o|154|4.5|16|6.4||3.8|0.8|0.98|ración|250
ensalada-cangrejo|Ensalada de cangrejo|o|211|4.5|13.8|17||5.6|2|1.35|ración|150
ensalada-col|Ensalada de col|o|160|1.2|10.7|10.5||6.7|1.4|0.88|ración|150
empanadillas|Empanadillas|o|250|6|31|11.1||3.7|2.9|1.1|unidad|40
gyozas|Gyozas|o|175|7.8|23.5|4.8||2.2|1.1|1.2|unidad|20
pizza-margarita|Pizza margarita|o|240|11.6|30.2|8.5||1.9|4.1|1.2|porción|120
pizza-cuatro-quesos|Pizza cuatro quesos|o|258|12|27|11||2.2|5.9|1.4|porción|120
pizza-atun|Pizza de atún|o|236|10.9|27|8.9|1.7|2.4|3.5|1.4|porción|120
pizza-pepperoni|Pizza de pepperoni|o|266|11|28.3|11.6|2.6|2.8|5|1.48|porción|120
pizza-prosciutto|Pizza prosciutto|o|221|11|25.3|7.2|1.9|2.5|3.1|1.3|porción|120
quiche|Quiche|o|243|8.3|20.2|14.4|0.7|2.1|7.8|0.87|porción|150
tortellini-carne|Pasta rellena de carne|o|294|10.8|40.7|7.8||2|2.8|1.4|plato|200
pasta-pesto|Pasta al pesto|o|173|5.4|19.3|7||1.7|2.1|0.86|plato|300
macarrones-queso|Macarrones con queso|o|159|8.8|18.4|6|0.9|1.7|2.7|0.84|plato|300
croquetas-jamon|Croquetas de jamón|o|196|7.2|21|9.1||3.4|3.2|1.14|unidad|30
croquetas-pollo|Croquetas de pollo|o|190|6.8|20.8|9||3.3|2.5|1.1|unidad|30
croquetas-bacalao|Croquetas de bacalao|o|192|6|21|8.7||3|1.9|1.17|unidad|30
bunuelos-bacalao|Buñuelos de bacalao|o|253|7.8|29|10.8||0.9|1.5|2.37|unidad|20
aros-cebolla|Aros de cebolla|o|223|3.8|28.5|11.4||4.7|1.9|0.92|unidad|20
fingers-queso|Palitos de queso rebozado|o|446|11|43.2|19|2.8|1.6|4.7|1.67|unidad|25
tequenos|Tequeños|o|341|12|32|17.7||3.4|8.9|1.15|unidad|30
sandwich-pollo|Sándwich de pollo|o|228|11|23.1|9.6||2.9|2.8|1.32|unidad|170
sandwich-atun|Sándwich de atún y huevo|o|236|10|22.5|10.2||2.7|1.5|1.14|unidad|170
sandwich-vegetal|Sándwich vegetal|o|197|6.5|22.6|9||3.2|2.5|0.84|unidad|170
wrap-pollo|Wrap de pollo|o|206|8|25.6|8.3||2.4|3|1.25|unidad|200
salsa-tomate|Tomate frito|o|78|1.3|9.1|3.6|1.2|6.4|0.5|0.95|cucharada|20
salsa-bolonesa|Salsa boloñesa|o|103|3.9|7.6|5.2||4.9|1.1|1.13|ración|100
salsa-carbonara|Salsa carbonara|o|171|4.6|4.4|13||2|4.7|1.2|ración|100
pesto|Pesto|g|415|4.4|6.3|40||2.4|5.6|2.19|cucharada|20
alioli|Alioli|g|647|1.1|2.8|69.4||1.5|8.7|1.15|cucharada|15
mayonesa-light|Mayonesa ligera|g|298|0.7|7.3|29||2.6|3.9|1.6|cucharada|15
mostaza|Mostaza|o|94|3.6|7.6|4.5||2.9|0.3|3.53|cucharadita|7
salsa-barbacoa|Salsa barbacoa|o|134|1.2|28.4|0.3||23|0.1|2|cucharada|18
salsa-soja|Salsa de soja|o|70|7|7.2|0||2|0|12.02|cucharada|15
salsa-cesar|Salsa César|g|321|2.1|6.1|31||4.1|4.2|1.9|cucharada|15
salsa-rosa|Salsa rosa|g|423|1.4|10|41||7.7|4.4|1.3|cucharada|15
salsa-yogur|Salsa de yogur|g|265|1.6|8.4|24|0.1|5.6|3|1.2|cucharada|15
salsa-queso|Salsa de queso|g|142|3.6|7|11||2.1|5.3|1.5|cucharada|20
sriracha|Salsa sriracha|o|111|1.5|22|0.8|0.6|15.6|0|3.7|cucharadita|5
mexicana|Salsa mexicana|o|43|1|7.7|0.5|1.4|5.2|0.1|1.75|cucharada|20
ketchup-0|Kétchup sin azúcar añadido|o|36|1.4|6.2|0|1.4|4|0|1.59|cucharada|15
vinagre-modena|Crema de vinagre de Módena|o|180|0.5|43.3|0||34|0|0.1|cucharadita|6
bechamel|Bechamel|o|129|3.7|10|6.5|0.5|3|3.3|0.75|cucharada|30
magdalena|Magdalena|o|437|5.4|51.8|23||26|3.2|0.62|unidad|35
sobao|Sobao|o|447|5.4|50.1|24.4||27|12|0.67|unidad|50
bizcocho|Bizcocho|o|417|5.8|50.2|21||26.2|3.2|0.66|porción|60
muffin|Muffin de chocolate|o|417|5.2|49.5|21.1||26|4|0.85|unidad|80
ensaimada|Ensaimada|o|455|6.4|50|25||18|12|0.46|unidad|60
palmera|Palmera de chocolate|o|536|4.8|54|32||27.5|20|0.7|unidad|80
palmera-hojaldre|Palmera de hojaldre|o|528|4.9|57|32||23|16|0.8|unidad|50
bollo-leche|Bollo de leche|o|352|8.7|51|12||12|2.3|0.9|unidad|40
rosquilla|Rosquilla|o|433|7.2|62|18.5||15.8|3.1|0.57|unidad|30
torrija|Torrija|o|279|3.6|30.2|11|0.9|16|3|0.39|unidad|100
berlina|Berlina rellena|o|430|6|42.2|24.9||18|12|0.8|unidad|70
gofre|Gofre|o|440|6|54|21.5|1.9|29|8.5|0.72|unidad|60
crepe|Crepe|o|222|6.6|28.4|9.9||7|3.3|0.85|unidad|40
galletas-maria|Galletas María|o|436|7|74|10.4|2.7|20|1.6|0.75|galleta|6
galletas-integrales|Galletas integrales|o|456|7.3|64.2|18||17|3|0.65|galleta|8
galletas-avena|Galletas de avena|o|472|7.5|60|21|6.7|17|4.3|0.46|galleta|14
galletas-rellenas|Galletas rellenas de crema|o|482|5.9|68|20|2.9|31|10|0.5|galleta|12
galletas-saladas|Galletas saladas|h|437|10|64|15|4|2.8|2.3|1.8|galleta|4
barquillo|Barquillos|o|483|5.3|66|22||35|12.8|0.2|unidad|6
barrita-cereales|Barrita de cereales|o|416|6.7|64.9|13|4.9|26.6|6.2|0.38|barrita|25
barrita-chocolate|Barrita de cereales con chocolate|o|438|7.2|55.2|17|5.7|28|7.4|0.35|barrita|25
barrita-energetica|Barrita energética|o|382|13.2|60.3|10.3|5.9|30.9|2.2|0.6|barrita|40
tarta-manzana|Tarta de manzana|o|351|3.5|48.4|17||24.1|4.8|0.5|porción|110
tarta-santiago|Tarta de Santiago|o|450|12|44|24.9||31.9|5.1|0.29|porción|80
tiramisu|Tiramisú|o|273|4.1|32.8|12||21|8.7|0.2|unidad|100
panna-cotta|Panna cotta|o|191|2.4|18.2|10.2||17.2|6.8|0.13|unidad|100
coulant|Coulant de chocolate|o|434|6|43|25.1|3.2|30|14|0.11|unidad|90
crema-catalana|Crema catalana|o|170|3.8|20|7.7||18|5|0.13|unidad|125
helado-cono|Cono de helado|o|290|3.6|36.3|14||26.2|11|0.2|unidad|70
helado-bombon|Bombón helado|o|342|4.8|31|23||28|13|0.15|unidad|60
helado-sandwich|Sándwich de helado|o|271|4.4|40|9.8||23|6.5|0.25|unidad|60
helado-proteinas|Helado de proteínas|o|162|9.7|18|4.5|3.4|7.9|3.1|0.24|bola|60
sorbete|Sorbete|o|113|0.3|26.1|0.2||23|0|0.03|bola|60
polo-hielo|Polo de hielo|o|92|0.5|20|0.2||18|0.1|0.04|unidad|70
chocolate-negro-70|Chocolate negro 70 %|o|557|8.7|34|41|10|28|25|0.02|onza|10
chocolate-blanco|Chocolate blanco|o|554|6.1|56|33.5||54|20|0.25|onza|10
chocolate-almendras|Chocolate con almendras|o|557|9.9|42|38|4.4|35|16.8|0.14|onza|12
chocolate-taza|Chocolate a la taza|o|422|5.5|64.9|17||50.4|8.9|0.03|taza|200
cacao-soluble|Cacao soluble azucarado|o|376|5.7|78|3||67|1.7|0.1|cucharada|10
caramelos|Caramelos|o|380|0.1|93|0.1||67.7|0|0.03|unidad|4
chicle|Chicle sin azúcar|o|161|0|67|0||0|0|0|unidad|1.4
nubes|Nubes de azúcar|o|341|4|78|0.1||65|0|0.1|unidad|6
regaliz|Regaliz|o|338|1.9|80|1||45|0.4|0.2|unidad|10
cheetos|Ganchitos de maíz con queso|o|493|5.8|62.9|23.1|2.7|2.6|2.7|1.6|bolsa|35
doritos|Triángulos de maíz|o|484|6.6|61.9|22.4|4.8|2.1|2.8|1.1|bolsa|45
patatas-light|Patatas fritas ligeras|o|452|4.5|67.4|17.6||2.9|1.9|2.7|bolsa|30
maiz-frito|Maíz frito|o|439|7.3|71|13||0.9|1.8|1.8|puñado|25
cortezas|Cortezas de cerdo|o|502|64|0.5|28.5||0.1|9.1|3.2|bolsa|35
chips-verduras|Chips de verduras|o|518|4.3|50.9|31||15|3.8|0.8|puñado|25
chips-lentejas|Aperitivo de lentejas|o|420|16|57.6|10|5.6|1.5|1.9|1.4|puñado|25
altramuces|Altramuces|p|104|9.6|10.5|2||0.5|0.2|4.25|puñado|40
miel|Miel de abeja|h|326|0.4|81.7|0|0|75|0|0|cucharada|20
sirope-agave|Sirope de agave|h|300|0.1|75|0.1||71.3|0|0.03|cucharada|15
sirope-0|Sirope sin calorías|o|6|0|0.8|0|0|0|0|0.22|cucharada|15
mermelada-0|Mermelada sin azúcar añadido|h|104|0.5|25.8|0|1.5|17.2|0|0|cucharada|20
dulce-leche|Dulce de leche|o|315|5.9|55|7.2||41|4.5|0.3|cucharada|20
membrillo|Dulce de membrillo|o|248|0.4|59.3|0.2||52|0|0.14|trozo|30
cafe-solo|Café solo|o|9|0.1|1.7|0.2|0||0.1|0.04|taza|40
cafe-capuchino|Capuchino soluble|o|395|15.8|61.2|6.8|2.2|43.2|4.8|0.9|sobre|15
cafe-frio|Café con leche frío envasado|o|60|3|8.6|1.6|0.5|8|1|0.16|vaso|230
horchata|Horchata|o|80|0.6|13|2.5||11|0.6|0.09|vaso|250
tinto-verano|Tinto de verano|o|24|0|1.8|0||1.7|0|0.04|vaso|250
sidra|Sidra|o|49|0.1|1.2|0|0||0|0.02|vaso|200
clara|Clara con limón|o|36|0.1|7.3|0||6.6|0|0.01|caña|250
ron|Ron, ginebra, whisky o vodka|o|231|0|0|0|||||copa|50
vermut|Vermut|o|160|0.2|13.7|0|0||0|0.02|copa|100
refresco-naranja|Refresco de naranja|o|24|0|5.6|0||5.5|0|0|lata|330
refresco-limon|Refresco de limón|o|18|0|4|0||3.8|0|0.01|lata|330
tonica|Tónica|o|27|0|6.4|0||6.4|0|0|botellín|200
gaseosa|Gaseosa|o|1|0|0|0||0|0|0.01|vaso|250
te-frio|Té frío|o|20|0|4.7|0||4.6|0|0.03|lata|330
isotonica|Bebida isotónica|o|22|0|5.2|0||4.6|0|0.1|botella|500
energetica-0|Bebida energética sin azúcar|o|2|0|0.2|0||0|0|0.11|lata|500
zumo-pina|Zumo de piña|o|46|0.3|11|0.1||9.9|0|0|vaso|200
zumo-manzana|Zumo de manzana|o|45|0.1|11|0.1||10|0|0|vaso|200
zumo-melocoton|Zumo o néctar de melocotón|o|44|0.5|10.4|0.1||9.4|0|0.01|vaso|200
zumo-tomate|Zumo de tomate|o|18|0.8|3.4|0.1||3.3|0|0.5|vaso|200
zumo-multifrutas|Zumo multifrutas|o|32|0.3|7.2|0.1||5.9|0|0|vaso|200
smoothie|Smoothie de frutas|o|53|0.6|11.7|0.3|1.1|10|0.1|0.01|botella|250
agua-coco|Agua de coco|o|20|0|4.8|0|0.1|4.4|0|0.08|vaso|250
kombucha|Kombucha|o|15|0.1|3|0.1||2.5|0.1|0|botella|250
bebida-aloe|Bebida de aloe vera|o|26|0|5|0||4.4|0|0|botella|500
caseina|Caseína en polvo|p|360|79.3|5.4|1.7||3|1|0.55|cazo|30
whey-iso|Proteína de suero aislada|p|364|83.3|4|1||1.3|0.4|0.5|cazo|30
proteina-vegetal|Proteína vegetal en polvo|p|374|69|9.4|6.4|4.3|1.4|1.5|1.1|cazo|30
proteina-huevo|Proteína de huevo en polvo|p|382|81.1|7.8|0|0||0|3.2|cazo|30
ganador-peso|Ganador de peso|h|377|22.9|58.9|3.9|3|5.6|1.3|0.35|cazo|50
crema-arroz-sabor|Crema de arroz con sabor|h|364|7.7|78.5|1.6|1.8|0.6|0.5|0.18|cazo|50
gel-energetico|Gel energético|h|248|0|61.7|0||25|0|0.13|gel|40
maltodextrina|Maltodextrina|h|384|0|96|0||6.3|0|0.01|cazo|30
galleta-proteinas|Galleta de proteínas|o|369|35|26.7|12.6|6.3|3.1|5.1|0.76|galleta|60
tortitas-proteinas|Tortitas de proteínas en polvo|p|368|52|29|4.7|4.6|3.1|1.6|1.09|ración|50
pan-proteinas|Pan proteico|h|279|23.6|16.7|10|9.1|1.8|1.3|1.1|rebanada|50
pasta-proteinas|Pasta de legumbres|h|346|22|51|2.4|7.5|2.2|0.5|0.02||
cacahuete-polvo|Cacahuete en polvo|p|412|48.9|18.5|12.5|12.9|7.9|2|0.07|cucharada|10
wasabi|Guisantes con wasabi|o|432|14.1|61|14||13.1|4.2|1|puñado|25
tortilla-envasada|Tortilla de patata envasada|o|158|5|12|9.7||1|1.6|1.03|porción|150
tortilla-francesa|Tortilla francesa|p|154|10.6|0.6|11.7|0||3.3|0.39|unidad|120
revuelto|Huevos revueltos|p|149|10|1.6|11|0||3.3|0.36|ración|120`
const GRUPO = { p: 'proteína', h: 'hidratos', g: 'grasa', v: 'verdura', f: 'fruta', l: 'lácteo', o: 'otro' } as const
export const ALIMENTOS_MAS: Alimento[] = TABLA.split('\n').map((l) => {
  const [id, nombre, g, kcal, p, h, gr, fib, az, sat, sal, u, n] = l.split('|') as string[], r = Object.fromEntries(([['fib', fib], ['az', az], ['sat', sat], ['sal', sal]] as const).flatMap(([k, v]) => v ? [[k, +v]] : []))
  return { id: 'm-' + id!, nombre: nombre!, grupo: GRUPO[g as keyof typeof GRUPO], kcal: +kcal!, p: +p!, h: +h!, g: +gr!, ...r, ...(u && { unidad: { nombre: u, gramos: +n! } }) }
})
